import {
  declareWorkoutEventsTopology,
  type EventEnvelope,
  EVENTS_EXCHANGE,
  rabbitUri,
  type RoutingKey,
} from '@ironpath/shared';
import { Inject, Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { type ConfirmChannel } from 'amqplib';
import { type AmqpConnectionManager, type ChannelWrapper, connect } from 'amqp-connection-manager';
import { TRAINING_CONFIG, type TrainingConfig } from '../config';

const PUBLISH_TIMEOUT_MS = 5_000;

/**
 * RabbitMQ publisher with publisher confirms: `publish` resolves only after the broker has persisted
 * the message (ConfirmChannel ack). amqp-connection-manager reconnects automatically.
 */
@Injectable()
export class EventPublisher implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventPublisher.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;

  constructor(@Inject(TRAINING_CONFIG) private readonly config: TrainingConfig) {}

  onModuleInit(): void {
    const connection = connect([rabbitUri(this.config)], {
      heartbeatIntervalInSeconds: 15,
      reconnectTimeInSeconds: 2,
    });
    connection.on('connect', () => this.logger.log('Connected to RabbitMQ'));
    connection.on('disconnect', ({ err }) =>
      this.logger.warn(`RabbitMQ disconnected: ${err?.message ?? 'unknown reason'}`),
    );
    this.channel = connection.createChannel({
      name: 'training-outbox',
      confirm: true,
      publishTimeout: PUBLISH_TIMEOUT_MS,
      setup: (channel: ConfirmChannel) => declareWorkoutEventsTopology(channel),
    });
    this.connection = connection;
  }

  async publish(routingKey: RoutingKey, envelope: EventEnvelope<unknown>): Promise<void> {
    if (!this.channel) throw new Error('Publisher is not initialised');
    await this.channel.publish(EVENTS_EXCHANGE, routingKey, Buffer.from(JSON.stringify(envelope)), {
      persistent: true,
      contentType: 'application/json',
      messageId: envelope.eventId,
      type: envelope.type,
      timestamp: Math.floor(Date.now() / 1000),
      timeout: PUBLISH_TIMEOUT_MS,
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }
}
