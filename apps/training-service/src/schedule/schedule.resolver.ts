import { notFound } from '@ironpath/shared';
import { AuthenticatedGuard, CurrentUserId } from '@ironpath/shared/nest';
import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { type WorkoutPlan } from '../plans/domain/plan';
import { PlansService } from '../plans/plans.service';
import { type ScheduledWorkout, type ScheduleStatus } from './domain/schedule';
import { ScheduleService } from './schedule.service';

@Resolver('ScheduledWorkout')
@UseGuards(AuthenticatedGuard)
export class ScheduleResolver {
  constructor(
    private readonly schedule: ScheduleService,
    private readonly plans: PlansService,
  ) {}

  @Query('mySchedule')
  mySchedule(
    @CurrentUserId() userId: string,
    @Args('from') from: unknown,
    @Args('to') to: unknown,
  ): Promise<ScheduledWorkout[]> {
    return this.schedule.mySchedule(userId, from, to);
  }

  @Mutation('schedulePlan')
  schedulePlan(
    @CurrentUserId() userId: string,
    @Args('planId') planId: string,
    @Args('date') date: unknown,
  ): Promise<ScheduledWorkout> {
    return this.schedule.schedulePlan(userId, planId, date);
  }

  @Mutation('unschedule')
  unschedule(@CurrentUserId() userId: string, @Args('id') id: string): Promise<boolean> {
    return this.schedule.unschedule(userId, id);
  }

  @ResolveField('status')
  status(@Parent() entry: ScheduledWorkout): ScheduleStatus {
    return this.schedule.status(entry);
  }

  @ResolveField('plan')
  async plan(@Parent() entry: ScheduledWorkout): Promise<WorkoutPlan> {
    const plan = await this.plans.getAny(entry.userId, entry.planId);
    if (!plan) throw notFound('Plan');
    return plan;
  }
}
