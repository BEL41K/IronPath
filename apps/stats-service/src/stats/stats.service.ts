import { validate } from '@ironpath/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { STATS_CONFIG, type StatsConfig } from '../config';
import {
  type ActivityDay,
  type ExerciseProgressPoint,
  type MuscleVolume,
  type PersonalRecord,
  type StatsOverview,
  type WeeklySummary,
} from './domain/models';
import { emptyWeek, fillDays, fillWeeks, progressPoints } from './domain/series';
import { computeStreaks } from './domain/streaks';
import { addDays, dayInZone, mondayOf } from './domain/weeks';
import { StatsRepository } from './stats.repository';

const weeksSchema = z.number().int().min(1).max(104);
const daysSchema = z.number().int().min(1).max(3660);
const exerciseIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

/** Read API of the analytics subgraph (SPEC §5.4). Calendar periods are local to APP_TZ. */
@Injectable()
export class StatsService {
  constructor(
    private readonly stats: StatsRepository,
    @Inject(STATS_CONFIG) private readonly config: StatsConfig,
  ) {}

  async overview(userId: string): Promise<StatsOverview> {
    const currentMonday = mondayOf(this.today());
    const [totals, activeWeeks, thisWeek] = await Promise.all([
      this.stats.totals(userId),
      this.stats.activeWeeks(userId, this.config.APP_TZ),
      this.stats.weeklySummaries(userId, this.config.APP_TZ, currentMonday),
    ]);
    return {
      totalWorkouts: totals.workouts,
      totalVolumeKg: Math.round(totals.volumeKg * 100) / 100,
      ...computeStreaks(activeWeeks, currentMonday),
      thisWeek: thisWeek.find((w) => w.weekStart === currentMonday) ?? emptyWeek(currentMonday),
    };
  }

  personalRecords(userId: string): Promise<PersonalRecord[]> {
    return this.stats.personalRecords(userId);
  }

  newRecords(userId: string, sessionId: string): Promise<PersonalRecord[]> {
    return this.stats.recordsOfSession(userId, sessionId);
  }

  /** Only days with the exercise; the chart connects the points. */
  async exerciseProgress(
    userId: string,
    rawExerciseId: unknown,
    rawDays: unknown,
  ): Promise<ExerciseProgressPoint[]> {
    const exerciseId = validate(exerciseIdSchema, rawExerciseId);
    const fromDay = addDays(this.today(), 1 - validate(daysSchema, rawDays));
    const performances = await this.stats.exercisePerformances(userId, exerciseId, fromDay);
    return progressPoints(performances, this.config.APP_TZ).filter((p) => p.date >= fromDay);
  }

  /** Exactly `weeks` weeks ending with the current one, zeros for weeks without workouts. */
  async weeklySummaries(userId: string, rawWeeks: unknown): Promise<WeeklySummary[]> {
    const weeks = validate(weeksSchema, rawWeeks);
    const currentMonday = mondayOf(this.today());
    const fromMonday = addDays(currentMonday, -7 * (weeks - 1));
    const rows = await this.stats.weeklySummaries(userId, this.config.APP_TZ, fromMonday);
    return fillWeeks(rows, currentMonday, weeks);
  }

  async muscleDistribution(userId: string, rawDays: unknown): Promise<MuscleVolume[]> {
    const fromDay = addDays(this.today(), 1 - validate(daysSchema, rawDays));
    return this.stats.muscleDistribution(userId, this.config.APP_TZ, fromDay);
  }

  /** Exactly `days` days ending today, zeros for days without workouts (heat map). */
  async activityCalendar(userId: string, rawDays: unknown): Promise<ActivityDay[]> {
    const days = validate(daysSchema, rawDays);
    const today = this.today();
    const rows = await this.stats.activityDays(userId, this.config.APP_TZ, addDays(today, 1 - days));
    return fillDays(rows, today, days);
  }

  private today(): string {
    return dayInZone(new Date(), this.config.APP_TZ);
  }
}
