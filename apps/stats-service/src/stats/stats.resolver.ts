import { AuthenticatedGuard, CurrentUserId } from '@ironpath/shared/nest';
import { UseGuards } from '@nestjs/common';
import { Parent, Query, ResolveField, Resolver, ResolveReference } from '@nestjs/graphql';
import {
  type ActivityDay,
  type ExerciseProgressPoint,
  type MuscleVolume,
  type PersonalRecord,
  type StatsOverview,
  type WeeklySummary,
} from './domain/models';
import { StatsService } from './stats.service';

@Resolver()
@UseGuards(AuthenticatedGuard)
export class StatsQueryResolver {
  constructor(private readonly stats: StatsService) {}

  @Query('statsOverview')
  statsOverview(@CurrentUserId() userId: string): Promise<StatsOverview> {
    return this.stats.overview(userId);
  }

  @Query('personalRecords')
  personalRecords(@CurrentUserId() userId: string): Promise<PersonalRecord[]> {
    return this.stats.personalRecords(userId);
  }

  @Query('exerciseProgress')
  exerciseProgress(): ExerciseProgressPoint[] {
    return this.stats.exerciseProgress();
  }

  @Query('weeklySummaries')
  weeklySummaries(): WeeklySummary[] {
    return this.stats.weeklySummaries();
  }

  @Query('muscleDistribution')
  muscleDistribution(): MuscleVolume[] {
    return this.stats.muscleDistribution();
  }

  @Query('activityCalendar')
  activityCalendar(): ActivityDay[] {
    return this.stats.activityCalendar();
  }
}

/** stats contributes WorkoutSession.newRecords to the entity owned by training-service. */
@Resolver('WorkoutSession')
export class WorkoutSessionStatsResolver {
  constructor(private readonly stats: StatsService) {}

  @ResolveReference()
  resolveReference(reference: { id: string }): { id: string } {
    return { id: reference.id };
  }

  @ResolveField('newRecords')
  @UseGuards(AuthenticatedGuard)
  newRecords(@CurrentUserId() userId: string, @Parent() session: { id: string }): Promise<PersonalRecord[]> {
    return this.stats.newRecords(userId, session.id);
  }
}

@Resolver('PersonalRecord')
export class PersonalRecordResolver {
  @ResolveField('exercise')
  exercise(@Parent() record: PersonalRecord): { __typename: 'Exercise'; id: string } {
    return { __typename: 'Exercise', id: record.exerciseId };
  }
}
