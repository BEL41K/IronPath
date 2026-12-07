import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model } from 'mongoose';
import {
  type ActivityDay,
  type MuscleVolume,
  type PersonalRecord,
  type WeeklySummary,
} from './domain/models';
import { type ExercisePerformance } from './domain/series';
import { PersonalRecordEntity, RecordEventEntity, WorkoutFactEntity } from './schemas/stats.schemas';

const DAY_MS = 86_400_000;

/**
 * Lower bound of `performedAt` for a period starting on a local calendar day: one extra day covers any
 * time zone offset, the exact cut is done on the local day string. Keeps the index on performedAt usable.
 */
function performedSince(firstDay: string): Date {
  return new Date(Date.parse(`${firstDay}T00:00:00Z`) - DAY_MS);
}

/** Local calendar day of performedAt as "YYYY-MM-DD". */
const localDay = (timeZone: string) => ({
  $dateToString: { date: '$performedAt', format: '%Y-%m-%d', timezone: timeZone },
});

/** Monday of the local week of performedAt as "YYYY-MM-DD" (SPEC §5.4: $dateTrunc, startOfWeek monday). */
const localWeek = (timeZone: string) => ({
  $dateToString: {
    date: { $dateTrunc: { date: '$performedAt', unit: 'week', startOfWeek: 'monday', timezone: timeZone } },
    format: '%Y-%m-%d',
    timezone: timeZone,
  },
});

/** Σ reps × weightKg over the sets of `$exercises` (after $unwind). */
const exerciseVolume = {
  $reduce: {
    input: '$exercises.sets',
    initialValue: 0,
    in: { $add: ['$$value', { $multiply: ['$$this.reps', '$$this.weightKg'] }] },
  },
};

/** Read side of the projection: aggregations over workout_facts and current records. */
@Injectable()
export class StatsRepository {
  constructor(
    @InjectModel(WorkoutFactEntity.name) private readonly facts: Model<WorkoutFactEntity>,
    @InjectModel(PersonalRecordEntity.name) private readonly records: Model<PersonalRecordEntity>,
    @InjectModel(RecordEventEntity.name) private readonly recordEvents: Model<RecordEventEntity>,
  ) {}

  async totals(userId: string): Promise<{ workouts: number; volumeKg: number }> {
    const [row] = await this.facts
      .aggregate<{ workouts: number; volumeKg: number }>([
        { $match: { userId } },
        { $group: { _id: null, workouts: { $sum: 1 }, volumeKg: { $sum: '$totalVolumeKg' } } },
      ])
      .exec();
    return { workouts: row?.workouts ?? 0, volumeKg: row?.volumeKg ?? 0 };
  }

  /** Mondays of all weeks with at least one workout. */
  async activeWeeks(userId: string, timeZone: string): Promise<string[]> {
    const rows = await this.facts
      .aggregate<{ _id: string }>([{ $match: { userId } }, { $group: { _id: localWeek(timeZone) } }])
      .exec();
    return rows.map((r) => r._id);
  }

  /** Weeks (local Mondays) from `fromMonday` on that have workouts. */
  async weeklySummaries(userId: string, timeZone: string, fromMonday: string): Promise<WeeklySummary[]> {
    return this.facts
      .aggregate<WeeklySummary>([
        { $match: { userId, performedAt: { $gte: performedSince(fromMonday) } } },
        { $addFields: { weekStart: localWeek(timeZone) } },
        { $match: { weekStart: { $gte: fromMonday } } },
        {
          $group: {
            _id: '$weekStart',
            workouts: { $sum: 1 },
            totalVolumeKg: { $sum: '$totalVolumeKg' },
            totalSets: { $sum: '$totalSets' },
            durationSec: { $sum: '$durationSec' },
          },
        },
        {
          $project: {
            _id: 0,
            weekStart: '$_id',
            workouts: 1,
            totalVolumeKg: { $round: ['$totalVolumeKg', 2] },
            totalSets: 1,
            durationMin: { $toInt: { $round: [{ $divide: ['$durationSec', 60] }, 0] } },
          },
        },
      ])
      .exec();
  }

  /** Local days from `fromDay` on that have workouts. */
  async activityDays(userId: string, timeZone: string, fromDay: string): Promise<ActivityDay[]> {
    return this.facts
      .aggregate<ActivityDay>([
        { $match: { userId, performedAt: { $gte: performedSince(fromDay) } } },
        { $addFields: { date: localDay(timeZone) } },
        { $match: { date: { $gte: fromDay } } },
        { $group: { _id: '$date', workouts: { $sum: 1 }, volumeKg: { $sum: '$totalVolumeKg' } } },
        { $project: { _id: 0, date: '$_id', workouts: 1, volumeKg: { $round: ['$volumeKg', 2] } } },
      ])
      .exec();
  }

  /** Volume and sets by primary muscle group since `fromDay`, largest volume first. */
  async muscleDistribution(userId: string, timeZone: string, fromDay: string): Promise<MuscleVolume[]> {
    return this.facts
      .aggregate<MuscleVolume>([
        { $match: { userId, performedAt: { $gte: performedSince(fromDay) } } },
        { $addFields: { date: localDay(timeZone) } },
        { $match: { date: { $gte: fromDay } } },
        { $unwind: '$exercises' },
        {
          $group: {
            _id: '$exercises.muscleGroup',
            volumeKg: { $sum: exerciseVolume },
            sets: { $sum: { $size: '$exercises.sets' } },
          },
        },
        { $project: { _id: 0, muscleGroup: '$_id', volumeKg: { $round: ['$volumeKg', 2] }, sets: 1 } },
        { $sort: { volumeKg: -1, sets: -1, muscleGroup: 1 } },
      ])
      .exec();
  }

  /** Sets of one exercise per workout since `fromDay` (rough bound; the exact cut is on local days). */
  async exercisePerformances(
    userId: string,
    exerciseId: string,
    fromDay: string,
  ): Promise<ExercisePerformance[]> {
    return this.facts
      .aggregate<ExercisePerformance>([
        {
          $match: {
            userId,
            'exercises.exerciseId': exerciseId,
            performedAt: { $gte: performedSince(fromDay) },
          },
        },
        { $unwind: '$exercises' },
        { $match: { 'exercises.exerciseId': exerciseId } },
        { $project: { _id: 0, performedAt: 1, sets: '$exercises.sets' } },
        { $sort: { performedAt: 1 } },
      ])
      .exec();
  }

  async personalRecords(userId: string): Promise<PersonalRecord[]> {
    return this.records
      .find({ userId })
      .sort({ achievedAt: -1, exerciseId: 1, type: 1 })
      .lean<PersonalRecord[]>()
      .exec();
  }

  async recordsOfSession(userId: string, sessionId: string): Promise<PersonalRecord[]> {
    return this.recordEvents
      .find({ userId, sessionId })
      .sort({ exerciseId: 1, type: 1 })
      .lean<PersonalRecord[]>()
      .exec();
  }
}
