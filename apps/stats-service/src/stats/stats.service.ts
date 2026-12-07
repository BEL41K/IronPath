import { Inject, Injectable } from '@nestjs/common';
import { STATS_CONFIG, type StatsConfig } from '../config';
import {
  type ActivityDay,
  type ExerciseProgressPoint,
  type MuscleVolume,
  type PersonalRecord,
  type StatsOverview,
  type WeeklySummary,
} from './domain/models';
import { dayInZone, mondayOf } from './domain/weeks';
import { StatsRepository } from './stats.repository';

/**
 * Phase 1 scope (SPEC §12): the read API is wired into the supergraph over the empty read model.
 * Time-series aggregates and streaks are built from the event projection in phase 2.
 */
@Injectable()
export class StatsService {
  constructor(
    private readonly stats: StatsRepository,
    @Inject(STATS_CONFIG) private readonly config: StatsConfig,
  ) {}

  async overview(userId: string): Promise<StatsOverview> {
    const totals = await this.stats.totals(userId);
    return {
      totalWorkouts: totals.workouts,
      totalVolumeKg: totals.volumeKg,
      currentStreakWeeks: 0,
      longestStreakWeeks: 0,
      thisWeek: this.emptyWeek(),
    };
  }

  personalRecords(userId: string): Promise<PersonalRecord[]> {
    return this.stats.personalRecords(userId);
  }

  newRecords(userId: string, sessionId: string): Promise<PersonalRecord[]> {
    return this.stats.recordsOfSession(userId, sessionId);
  }

  exerciseProgress(): ExerciseProgressPoint[] {
    return [];
  }

  weeklySummaries(): WeeklySummary[] {
    return [];
  }

  muscleDistribution(): MuscleVolume[] {
    return [];
  }

  activityCalendar(): ActivityDay[] {
    return [];
  }

  private emptyWeek(): WeeklySummary {
    const weekStart = mondayOf(dayInZone(new Date(), this.config.APP_TZ));
    return { weekStart, workouts: 0, totalVolumeKg: 0, totalSets: 0, durationMin: 0 };
  }
}
