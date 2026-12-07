import {
  RoutingKey,
  type WorkoutCompletedV1,
  type WorkoutDeletedV1,
  type WorkoutEvent,
} from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { factFromEvent } from '../domain/facts';
import { detectNewRecords, recomputeRecords, workoutBests } from '../domain/records';
import { ProjectionRepository } from './projection.repository';

export type ApplyOutcome = 'applied' | 'duplicate';

/**
 * Builds the stats read model from training events (CQRS-lite, SPEC §4.1). Every step is idempotent on
 * its own, and processed eventIds are remembered, so redelivery never doubles the statistics (НФТ-05).
 */
@Injectable()
export class ProjectionService {
  constructor(private readonly projection: ProjectionRepository) {}

  async apply(event: WorkoutEvent): Promise<ApplyOutcome> {
    if (await this.projection.isProcessed(event.eventId)) return 'duplicate';
    if (event.type === RoutingKey.WorkoutCompleted) await this.applyCompleted(event.payload);
    else await this.applyDeleted(event.payload);
    await this.projection.markProcessed(event.eventId, event.type);
    return 'applied';
  }

  private async applyCompleted(payload: WorkoutCompletedV1): Promise<void> {
    // The deletion may overtake the completion (retries, two relay instances): keep the session gone.
    if (await this.projection.isSessionDeleted(payload.sessionId)) return;

    const fact = factFromEvent(payload);
    await this.projection.upsertFact(fact);

    const exerciseIds = [...new Set(fact.exercises.map((e) => e.exerciseId))];
    const stored = await this.projection.currentRecords(fact.userId, exerciseIds);
    // Records this session already holds (a replay after a crash) are compared against nothing.
    const current = new Map<string, number>();
    for (const [key, record] of stored) {
      if (record.sessionId !== fact.sessionId) current.set(key, record.value);
    }

    for (const candidate of detectNewRecords(workoutBests(fact.exercises), current)) {
      const record = {
        ...candidate,
        userId: fact.userId,
        sessionId: fact.sessionId,
        achievedAt: fact.performedAt,
      };
      if (await this.projection.raiseRecord(record)) await this.projection.saveRecordEvent(record);
    }
  }

  private async applyDeleted(payload: WorkoutDeletedV1): Promise<void> {
    const { sessionId, userId } = payload;
    await this.projection.markSessionDeleted(sessionId);
    const fact = await this.projection.deleteFact(sessionId);
    await this.projection.deleteRecordEvents(sessionId);

    // Affected exercises: those of the deleted workout plus any record still pointing at it (replay).
    const affected = new Set([
      ...(fact?.exercises.map((e) => e.exerciseId) ?? []),
      ...(await this.projection.exercisesWithRecordsOf(userId, sessionId)),
    ]);
    if (affected.size === 0) return;
    const exerciseIds = [...affected];
    const remaining = await this.projection.factsWithExercises(userId, exerciseIds);
    await this.projection.replaceRecords(userId, exerciseIds, recomputeRecords(remaining, affected));
  }
}
