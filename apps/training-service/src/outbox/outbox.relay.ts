import { type WorkoutEvent, workoutEventSchema } from '@ironpath/shared';
import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { CatalogClient } from '../catalog/catalog.client';
import {
  ALERT_AFTER_ATTEMPTS,
  buildWorkoutCompletedPayload,
  retryDelayMs,
  toEnvelope,
} from './domain/outbox';
import { EventPublisher } from './event-publisher';
import { type ClaimedEvent, type DueEvent, OutboxRepository } from './outbox.repository';

const POLL_INTERVAL_MS = 2_000;
const BATCH_SIZE = 50;
/** While an instance publishes an entry, other relay instances skip it. */
const LEASE_MS = 30_000;

/**
 * Outbox relay (SPEC §6): every 2 s and right after each write ("kick") publishes unpublished events
 * with publisher confirms and marks them published. Failures are retried with exponential backoff.
 * Delivery is at-least-once; stats-service deduplicates by eventId.
 */
@Injectable()
export class OutboxRelay implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(OutboxRelay.name);
  private timer?: NodeJS.Timeout;
  private running: Promise<void> | null = null;
  private rerun = false;
  private stopped = false;

  constructor(
    private readonly outbox: OutboxRepository,
    private readonly publisher: EventPublisher,
    private readonly catalog: CatalogClient,
  ) {}

  onApplicationBootstrap(): void {
    this.timer = setInterval(() => this.kick(), POLL_INTERVAL_MS);
    this.kick();
  }

  async onApplicationShutdown(): Promise<void> {
    this.stopped = true;
    clearInterval(this.timer);
    await this.running;
  }

  /** Starts a pass now; if one is running, another pass follows it. Never throws. */
  kick(): void {
    if (this.stopped) return;
    if (this.running) {
      this.rerun = true;
      return;
    }
    this.running = this.pass()
      .then((more) => {
        if (more) this.rerun = true;
      })
      .catch((error: unknown) => this.logger.error(`Outbox pass failed: ${errorMessage(error)}`))
      .finally(() => {
        this.running = null;
        if (this.rerun) {
          this.rerun = false;
          this.kick();
        }
      });
  }

  /** One batch, sequentially (keeps chronological order). Returns true if more entries may be due. */
  private async pass(): Promise<boolean> {
    const due = await this.outbox.findDue(new Date(), BATCH_SIZE);
    for (const item of due) {
      if (this.stopped) return false;
      await this.publishOne(item);
    }
    return due.length >= BATCH_SIZE;
  }

  private async publishOne(due: DueEvent): Promise<void> {
    const now = new Date();
    const event = await this.outbox.claim(due, now, new Date(now.getTime() + LEASE_MS));
    if (!event) return; // published or leased by another instance meanwhile
    try {
      const message = await this.toMessage(event);
      await this.publisher.publish(message.type, message);
      await this.outbox.markPublished(event, new Date());
    } catch (error) {
      await this.recordFailure(event, error);
    }
  }

  private async toMessage(event: ClaimedEvent): Promise<WorkoutEvent> {
    if (event.source === 'tombstone') {
      return workoutEventSchema.parse(toEnvelope(event.entry, event.payload, event.createdAt));
    }
    const { session } = event;
    const exerciseIds = session.exercises
      .filter((e) => e.sets.some((s) => s.completed))
      .map((e) => e.exerciseId);
    const catalog = await this.catalog.getExercises(exerciseIds);
    const { payload, unknownExerciseIds } = buildWorkoutCompletedPayload(session, catalog);
    if (unknownExerciseIds.length > 0) {
      this.logger.warn(
        `Session ${session.id}: exercises unknown to catalog are left out of the event: ${unknownExerciseIds.join(', ')}`,
      );
    }
    // Validate against the shared contract before it leaves the service.
    return workoutEventSchema.parse(toEnvelope(event.entry, payload, session.finishedAt ?? new Date()));
  }

  private async recordFailure(event: ClaimedEvent, error: unknown): Promise<void> {
    const attempts = event.entry.attempts + 1;
    const delay = retryDelayMs(attempts);
    const text =
      `Publishing ${event.entry.type} ${event.entry.eventId} failed (attempt ${attempts}), ` +
      `retry in ${delay} ms: ${errorMessage(error)}`;
    if (attempts >= ALERT_AFTER_ATTEMPTS) this.logger.error(text);
    else this.logger.warn(text);
    try {
      await this.outbox.markFailed(event, new Date(Date.now() + delay), errorMessage(error));
    } catch (markError) {
      // The lease expires on its own, so the entry is retried anyway.
      this.logger.error(`Could not record the failure of ${event.entry.eventId}: ${errorMessage(markError)}`);
    }
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
