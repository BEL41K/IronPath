import { setTimeout as sleep } from 'node:timers/promises';
import {
  declareWorkoutEventsTopology,
  rabbitUri,
  STATS_QUEUE,
  type WorkoutEvent,
  workoutEventSchema,
} from '@ironpath/shared';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { type Channel, type ConsumeMessage } from 'amqplib';
import { type AmqpConnectionManager, type ChannelWrapper, connect } from 'amqp-connection-manager';
import { STATS_CONFIG, type StatsConfig } from '../../config';
import { ProjectionService } from './projection.service';

const PREFETCH = 10;
/** Pause before returning a message after a database error, so a Mongo outage is not a hot loop. */
const REQUEUE_DELAY_MS = 1_000;

/**
 * AMQP consumer of training events (SPEC §6): manual ack, prefetch 10.
 * - invalid message (JSON/zod) → nack without requeue → dead-lettered to stats.dlq;
 * - processing error (e.g. Mongo unavailable) → nack with requeue;
 * - success or duplicate → ack.
 * Messages are applied one at a time: record detection compares with the current records, and
 * sequential processing keeps that comparison consistent within an instance.
 */
@Injectable()
export class WorkoutEventsConsumer implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(WorkoutEventsConsumer.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly projection: ProjectionService,
    @Inject(STATS_CONFIG) private readonly config: StatsConfig,
  ) {}

  onApplicationBootstrap(): void {
    const connection = connect([rabbitUri(this.config)], {
      heartbeatIntervalInSeconds: 15,
      reconnectTimeInSeconds: 2,
    });
    connection.on('connect', () => this.logger.log('Connected to RabbitMQ'));
    connection.on('disconnect', ({ err }) =>
      this.logger.warn(`RabbitMQ disconnected: ${err?.message ?? 'unknown reason'}`),
    );
    const channel = connection.createChannel({
      name: 'stats-consumer',
      setup: (ch: Channel) => declareWorkoutEventsTopology(ch),
    });
    // Not awaited: the HTTP API must start even while the broker is down; the consumer attaches on connect.
    channel
      .consume(STATS_QUEUE, (message) => this.enqueue(message), { prefetch: PREFETCH, noAck: false })
      .catch((error: unknown) => this.logger.error(`Cannot consume ${STATS_QUEUE}: ${errorMessage(error)}`));
    this.connection = connection;
    this.channel = channel;
  }

  async onApplicationShutdown(): Promise<void> {
    await this.channel?.cancelAll().catch(() => undefined);
    await this.queue;
    await this.channel?.close();
    await this.connection?.close();
  }

  private enqueue(message: ConsumeMessage): void {
    this.queue = this.queue.then(() => this.handle(message));
  }

  private async handle(message: ConsumeMessage): Promise<void> {
    const channel = this.channel;
    if (!channel) return;

    let event: WorkoutEvent;
    try {
      event = workoutEventSchema.parse(JSON.parse(message.content.toString('utf8')));
    } catch (error) {
      this.logger.warn(
        `Invalid message ${message.properties.messageId ?? '?'} → DLQ: ${errorMessage(error)}`,
      );
      channel.nack(message, false, false);
      return;
    }

    const started = Date.now();
    try {
      const outcome = await this.projection.apply(event);
      channel.ack(message);
      this.logger.log(`${event.type} ${event.eventId}: ${outcome} in ${Date.now() - started} ms`);
    } catch (error) {
      this.logger.error(`${event.type} ${event.eventId} failed, requeue: ${errorMessage(error)}`);
      await sleep(REQUEUE_DELAY_MS);
      channel.nack(message, false, true);
    }
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
