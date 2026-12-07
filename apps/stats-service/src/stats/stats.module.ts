import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PersonalRecordEntity,
  PersonalRecordSchema,
  RecordEventEntity,
  RecordEventSchema,
  WorkoutFactEntity,
  WorkoutFactSchema,
} from './schemas/stats.schemas';
import { StatsRepository } from './stats.repository';
import { PersonalRecordResolver, StatsQueryResolver, WorkoutSessionStatsResolver } from './stats.resolver';
import { StatsService } from './stats.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: WorkoutFactEntity.name, schema: WorkoutFactSchema },
      { name: PersonalRecordEntity.name, schema: PersonalRecordSchema },
      { name: RecordEventEntity.name, schema: RecordEventSchema },
    ]),
  ],
  providers: [
    StatsRepository,
    StatsService,
    StatsQueryResolver,
    WorkoutSessionStatsResolver,
    PersonalRecordResolver,
  ],
})
export class StatsModule {}
