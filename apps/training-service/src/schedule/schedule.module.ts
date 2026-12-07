import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlansModule } from '../plans/plans.module';
import { ScheduleRepository } from './schedule.repository';
import { ScheduleResolver } from './schedule.resolver';
import { ScheduleService } from './schedule.service';
import { ScheduledWorkoutEntity, ScheduledWorkoutSchema } from './schemas/scheduled-workout.schema';

@Module({
  imports: [
    PlansModule,
    MongooseModule.forFeature([{ name: ScheduledWorkoutEntity.name, schema: ScheduledWorkoutSchema }]),
  ],
  providers: [ScheduleRepository, ScheduleService, ScheduleResolver],
  exports: [ScheduleService],
})
export class ScheduleModule {}
