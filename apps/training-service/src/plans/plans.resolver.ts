import { AuthenticatedGuard, CurrentUserId } from '@ironpath/shared/nest';
import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Parent, Query, ResolveField, Resolver, ResolveReference } from '@nestjs/graphql';
import { userIdFromContext } from '../common/request-user';
import { type PlanExercise, type WorkoutPlan } from './domain/plan';
import { PlansService } from './plans.service';

@Resolver('WorkoutPlan')
export class PlansResolver {
  constructor(private readonly plans: PlansService) {}

  @Query('myPlans')
  @UseGuards(AuthenticatedGuard)
  myPlans(@CurrentUserId() userId: string): Promise<WorkoutPlan[]> {
    return this.plans.myPlans(userId);
  }

  @Query('plan')
  @UseGuards(AuthenticatedGuard)
  plan(@CurrentUserId() userId: string, @Args('id') id: string): Promise<WorkoutPlan | null> {
    return this.plans.getActive(userId, id);
  }

  @Mutation('createPlan')
  @UseGuards(AuthenticatedGuard)
  create(@CurrentUserId() userId: string, @Args('input') input: unknown): Promise<WorkoutPlan> {
    return this.plans.create(userId, input);
  }

  @Mutation('updatePlan')
  @UseGuards(AuthenticatedGuard)
  update(
    @CurrentUserId() userId: string,
    @Args('id') id: string,
    @Args('input') input: unknown,
  ): Promise<WorkoutPlan> {
    return this.plans.update(userId, id, input);
  }

  @Mutation('deletePlan')
  @UseGuards(AuthenticatedGuard)
  delete(@CurrentUserId() userId: string, @Args('id') id: string): Promise<boolean> {
    return this.plans.delete(userId, id);
  }

  @Mutation('duplicatePlan')
  @UseGuards(AuthenticatedGuard)
  duplicate(@CurrentUserId() userId: string, @Args('id') id: string): Promise<WorkoutPlan> {
    return this.plans.duplicate(userId, id);
  }

  @ResolveField('exercises')
  exercises(@Parent() plan: WorkoutPlan): PlanExercise[] {
    return [...plan.exercises].sort((a, b) => a.order - b.order);
  }

  @ResolveReference()
  resolveReference(reference: { id: string }, context: object): Promise<WorkoutPlan | null> | null {
    const userId = userIdFromContext(context);
    return userId ? this.plans.getAny(userId, reference.id) : null;
  }
}

/** PlanExercise.exercise is an entity reference resolved by catalog-service. */
@Resolver('PlanExercise')
export class PlanExerciseResolver {
  @ResolveField('exercise')
  exercise(@Parent() item: PlanExercise): { __typename: 'Exercise'; id: string } {
    return { __typename: 'Exercise', id: item.exerciseId };
  }
}
