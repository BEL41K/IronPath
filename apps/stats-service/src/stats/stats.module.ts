import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProjectionRepository } from './projection/projection.repository';
import { ProjectionService } from './projection/projection.service';
import { WorkoutEventsConsumer } from './projection/workout-events.consumer';
import {
  DeletedSessionEntity,
  DeletedSessionSchema,
  PersonalRecordEntity,
  PersonalRecordSchema,
  ProcessedEventEntity,
  ProcessedEventSchema,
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
      { name: ProcessedEventEntity.name, schema: ProcessedEventSchema },
      { name: DeletedSessionEntity.name, schema: DeletedSessionSchema },
    ]),
  ],
  providers: [
    // Read side (GraphQL)
    StatsRepository,
    StatsService,
    StatsQueryResolver,
    WorkoutSessionStatsResolver,
    PersonalRecordResolver,
    // Write side (AMQP projection)
    ProjectionRepository,
    ProjectionService,
    WorkoutEventsConsumer,
  ],
})
export class StatsModule {}
