import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model } from 'mongoose';
import { type PersonalRecord } from './domain/models';
import { PersonalRecordEntity, RecordEventEntity, WorkoutFactEntity } from './schemas/stats.schemas';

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

  async personalRecords(userId: string): Promise<PersonalRecord[]> {
    return this.records.find({ userId }).sort({ achievedAt: -1 }).lean<PersonalRecord[]>().exec();
  }

  async recordsOfSession(userId: string, sessionId: string): Promise<PersonalRecord[]> {
    return this.recordEvents
      .find({ userId, sessionId })
      .sort({ exerciseId: 1, type: 1 })
      .lean<PersonalRecord[]>()
      .exec();
  }
}
