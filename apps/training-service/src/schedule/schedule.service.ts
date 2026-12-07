import { badInput, notFound, validate } from '@ironpath/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { daysBetween, dayInZone } from '../common/dates';
import { TRAINING_CONFIG, type TrainingConfig } from '../config';
import { PlansService } from '../plans/plans.service';
import {
  MAX_SCHEDULE_RANGE_DAYS,
  type ScheduledWorkout,
  scheduleStatus,
  type ScheduleStatus,
} from './domain/schedule';
import { ScheduleRepository } from './schedule.repository';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');

@Injectable()
export class ScheduleService {
  constructor(
    private readonly schedule: ScheduleRepository,
    private readonly plans: PlansService,
    @Inject(TRAINING_CONFIG) private readonly config: TrainingConfig,
  ) {}

  mySchedule(userId: string, rawFrom: unknown, rawTo: unknown): Promise<ScheduledWorkout[]> {
    const from = validate(day, rawFrom);
    const to = validate(day, rawTo);
    const span = daysBetween(from, to);
    if (span < 0) throw badInput('"from" must not be after "to"');
    if (span > MAX_SCHEDULE_RANGE_DAYS)
      throw badInput(`Range must not exceed ${MAX_SCHEDULE_RANGE_DAYS} days`);
    return this.schedule.listRange(userId, from, to);
  }

  async schedulePlan(userId: string, planId: string, rawDate: unknown): Promise<ScheduledWorkout> {
    const date = validate(day, rawDate);
    await this.plans.requireActive(userId, planId);
    return this.schedule.create(userId, planId, date);
  }

  async unschedule(userId: string, id: string): Promise<boolean> {
    if (!(await this.schedule.delete(userId, id))) throw notFound('Scheduled workout');
    return true;
  }

  async requireOwned(userId: string, id: string): Promise<ScheduledWorkout> {
    const entry = await this.schedule.findOwned(userId, id);
    if (!entry) throw notFound('Scheduled workout');
    return entry;
  }

  async linkSession(userId: string, entryId: string, sessionId: string): Promise<void> {
    if (!(await this.schedule.linkSession(userId, entryId, sessionId))) {
      throw badInput('This scheduled workout has already been started');
    }
  }

  markCompleted(sessionId: string, completedAt: Date): Promise<void> {
    return this.schedule.markCompleted(sessionId, completedAt);
  }

  detachSession(sessionId: string): Promise<void> {
    return this.schedule.detachSession(sessionId);
  }

  status(entry: ScheduledWorkout): ScheduleStatus {
    return scheduleStatus(entry, dayInZone(new Date(), this.config.APP_TZ));
  }
}
