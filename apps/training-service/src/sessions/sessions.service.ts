import { randomUUID } from 'node:crypto';
import { badInput, notFound, RoutingKey, validate } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { newOutboxEntry, type OutboxEntry } from '../outbox/domain/outbox';
import { OutboxRelay } from '../outbox/outbox.relay';
import { OutboxRepository } from '../outbox/outbox.repository';
import { DEFAULT_REST_SECONDS } from '../plans/domain/plan';
import { objectId } from '../plans/dto/plan.inputs';
import { PlansService } from '../plans/plans.service';
import { ScheduleService } from '../schedule/schedule.service';
import {
  addExercise,
  addSet,
  complete,
  DEFAULT_SESSION_NAME,
  deleteSet,
  exercisesFromPlan,
  removeExercise,
  type SessionExercise,
  updateSet,
  type WorkoutSession,
  type WorkoutSet,
} from './domain/session';
import {
  logSetInputSchema,
  notesSchema,
  paginationSchema,
  pastWorkoutInputSchema,
  type SetInput,
  startSessionInputSchema,
} from './dto/session.inputs';
import { SessionsRepository } from './sessions.repository';

/** A deletion tombstone becomes publishable by itself after this delay if it was never released. */
const TOMBSTONE_SAFETY_DELAY_MS = 60_000;

export interface LastPerformance {
  sessionId: string;
  performedAt: Date;
  sets: WorkoutSet[];
}

@Injectable()
export class SessionsService {
  constructor(
    private readonly sessions: SessionsRepository,
    private readonly plans: PlansService,
    private readonly schedule: ScheduleService,
    private readonly outbox: OutboxRepository,
    private readonly relay: OutboxRelay,
  ) {}

  // ----- queries

  active(userId: string): Promise<WorkoutSession | null> {
    return this.sessions.findActive(userId);
  }

  get(userId: string, id: string): Promise<WorkoutSession | null> {
    return this.sessions.findOwned(userId, id);
  }

  history(
    userId: string,
    limit: unknown,
    offset: unknown,
  ): Promise<{ items: WorkoutSession[]; total: number }> {
    const page = validate(paginationSchema, { limit, offset });
    return this.sessions.listCompleted(userId, page.limit, page.offset);
  }

  async lastPerformance(userId: string, rawExerciseId: unknown): Promise<LastPerformance | null> {
    const exerciseId = validate(objectId, rawExerciseId);
    const session = await this.sessions.findLastCompletedWithExercise(userId, exerciseId);
    const exercise = session?.exercises.find((e) => e.exerciseId === exerciseId);
    if (!session || !exercise) return null;
    return {
      sessionId: session.id,
      performedAt: session.startedAt,
      sets: exercise.sets.filter((s) => s.completed),
    };
  }

  // ----- lifecycle

  async start(userId: string, rawInput: unknown): Promise<WorkoutSession> {
    const input = validate(startSessionInputSchema, rawInput);
    let planId = input.planId ?? null;
    if (input.scheduledWorkoutId) {
      const entry = await this.schedule.requireOwned(userId, input.scheduledWorkoutId);
      if (planId && planId !== entry.planId) throw badInput('planId does not match the scheduled workout');
      planId = entry.planId;
    }
    const plan = planId ? await this.plans.requireActive(userId, planId) : null;

    const session = await this.sessions.create({
      userId,
      name: input.name ?? plan?.name ?? DEFAULT_SESSION_NAME,
      planId,
      scheduledWorkoutId: input.scheduledWorkoutId ?? null,
      status: 'IN_PROGRESS',
      startedAt: new Date(),
      finishedAt: null,
      durationSec: null,
      notes: null,
      exercises: plan ? exercisesFromPlan(plan.exercises, () => this.sessions.newId()) : [],
    });

    if (input.scheduledWorkoutId) {
      try {
        await this.schedule.linkSession(userId, input.scheduledWorkoutId, session.id);
      } catch (error) {
        await this.sessions.delete(userId, session.id);
        throw error;
      }
    }
    return session;
  }

  async complete(userId: string, id: string, rawNotes: unknown): Promise<WorkoutSession> {
    const notes = validate(notesSchema, rawNotes) ?? null;
    const completed = complete(await this.require(userId, id), new Date(), notes);
    // Status change and WorkoutCompleted outbox entry are one atomic document update.
    const session = await this.sessions.save(completed, this.newOutboxEntry(RoutingKey.WorkoutCompleted));
    this.relay.kick();
    if (session.scheduledWorkoutId)
      await this.schedule.markCompleted(session.id, session.finishedAt ?? new Date());
    return session;
  }

  async discard(userId: string, id: string): Promise<boolean> {
    const session = await this.require(userId, id);
    if (session.status !== 'IN_PROGRESS') throw badInput('Only an active workout can be discarded');
    await this.sessions.delete(userId, id);
    if (session.scheduledWorkoutId) await this.schedule.detachSession(session.id);
    return true;
  }

  async logPast(userId: string, rawInput: unknown): Promise<WorkoutSession> {
    const input = validate(pastWorkoutInputSchema, rawInput);
    if (input.startedAt.getTime() > Date.now()) throw badInput('startedAt must not be in the future');
    if (input.planId) await this.plans.requireActive(userId, input.planId);

    const exercises: SessionExercise[] = input.exercises.map((e, index) => ({
      exerciseId: e.exerciseId,
      order: index,
      restSeconds: DEFAULT_REST_SECONDS,
      sets: e.sets.map((s) => this.newSet(s)),
    }));
    const durationSec = input.durationMin * 60;
    const session = await this.sessions.create(
      {
        userId,
        name: input.name,
        planId: input.planId ?? null,
        scheduledWorkoutId: null,
        status: 'COMPLETED',
        startedAt: input.startedAt,
        finishedAt: new Date(input.startedAt.getTime() + durationSec * 1000),
        durationSec,
        notes: input.notes ?? null,
        exercises,
      },
      this.newOutboxEntry(RoutingKey.WorkoutCompleted),
    );
    this.relay.kick();
    return session;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const session = await this.require(userId, id);
    if (session.status !== 'COMPLETED') throw badInput('Use discardSession for an active workout');
    // No multi-document transactions: the tombstone is written first with a deferred start, released
    // after the delete and removed if the delete fails. A crash in between still publishes it later.
    const tombstoneId = await this.outbox.addTombstone(
      { sessionId: session.id, userId },
      this.newOutboxEntry(RoutingKey.WorkoutDeleted, TOMBSTONE_SAFETY_DELAY_MS),
    );
    try {
      if (!(await this.sessions.delete(userId, id))) throw notFound('Workout');
    } catch (error) {
      await this.outbox.removeTombstone(tombstoneId);
      throw error;
    }
    await this.outbox.releaseTombstone(tombstoneId);
    this.relay.kick();
    if (session.scheduledWorkoutId) await this.schedule.detachSession(session.id);
    return true;
  }

  // ----- editing an active workout

  async addExercise(userId: string, sessionId: string, rawExerciseId: unknown): Promise<WorkoutSession> {
    const exerciseId = validate(objectId, rawExerciseId);
    return this.sessions.save(addExercise(await this.require(userId, sessionId), exerciseId));
  }

  async removeExercise(userId: string, sessionId: string, exerciseId: string): Promise<WorkoutSession> {
    return this.sessions.save(removeExercise(await this.require(userId, sessionId), exerciseId));
  }

  async logSet(
    userId: string,
    sessionId: string,
    exerciseId: string,
    rawInput: unknown,
  ): Promise<WorkoutSession> {
    const set = this.newSet(validate(logSetInputSchema, rawInput));
    return this.sessions.save(addSet(await this.require(userId, sessionId), exerciseId, set));
  }

  async updateSet(
    userId: string,
    sessionId: string,
    setId: string,
    rawInput: unknown,
  ): Promise<WorkoutSession> {
    const input = validate(logSetInputSchema, rawInput);
    const session = await this.require(userId, sessionId);
    const current = session.exercises.flatMap((e) => e.sets).find((s) => s.id === setId);
    if (!current) throw notFound('Set');
    return this.sessions.save(
      updateSet(session, setId, {
        reps: input.reps,
        weightKg: input.weightKg,
        completed: input.completed ?? current.completed,
        rpe: input.rpe === undefined ? current.rpe : input.rpe,
      }),
    );
  }

  async deleteSet(userId: string, sessionId: string, setId: string): Promise<WorkoutSession> {
    return this.sessions.save(deleteSet(await this.require(userId, sessionId), setId));
  }

  private async require(userId: string, id: string): Promise<WorkoutSession> {
    const session = await this.sessions.findOwned(userId, id);
    if (!session) throw notFound('Workout');
    return session;
  }

  private newSet(input: SetInput): WorkoutSet {
    return {
      id: this.sessions.newId(),
      reps: input.reps,
      weightKg: input.weightKg,
      completed: input.completed ?? true,
      rpe: input.rpe ?? null,
    };
  }

  /** eventId is fixed when the fact is written, so every redelivery carries the same id. */
  private newOutboxEntry(type: RoutingKey, delayMs = 0): OutboxEntry {
    return newOutboxEntry(type, randomUUID(), new Date(Date.now() + delayMs));
  }
}
