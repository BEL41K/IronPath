import { AuthenticatedGuard, CurrentUserId } from '@ironpath/shared/nest';
import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Parent, Query, ResolveField, Resolver, ResolveReference } from '@nestjs/graphql';
import { userIdFromContext } from '../common/request-user';
import { type WorkoutPlan } from '../plans/domain/plan';
import { PlansService } from '../plans/plans.service';
import { type SessionExercise, totalSets, totalVolumeKg, type WorkoutSession } from './domain/session';
import { type LastPerformance, SessionsService } from './sessions.service';

@Resolver('WorkoutSession')
export class SessionsResolver {
  constructor(
    private readonly sessions: SessionsService,
    private readonly plans: PlansService,
  ) {}

  // ----- queries

  @Query('activeSession')
  @UseGuards(AuthenticatedGuard)
  activeSession(@CurrentUserId() userId: string): Promise<WorkoutSession | null> {
    return this.sessions.active(userId);
  }

  @Query('mySessions')
  @UseGuards(AuthenticatedGuard)
  mySessions(
    @CurrentUserId() userId: string,
    @Args('limit') limit: number,
    @Args('offset') offset: number,
  ): Promise<{ items: WorkoutSession[]; total: number }> {
    return this.sessions.history(userId, limit, offset);
  }

  @Query('session')
  @UseGuards(AuthenticatedGuard)
  session(@CurrentUserId() userId: string, @Args('id') id: string): Promise<WorkoutSession | null> {
    return this.sessions.get(userId, id);
  }

  @Query('lastPerformance')
  @UseGuards(AuthenticatedGuard)
  lastPerformance(
    @CurrentUserId() userId: string,
    @Args('exerciseId') exerciseId: string,
  ): Promise<LastPerformance | null> {
    return this.sessions.lastPerformance(userId, exerciseId);
  }

  // ----- lifecycle

  @Mutation('startSession')
  @UseGuards(AuthenticatedGuard)
  start(@CurrentUserId() userId: string, @Args('input') input: unknown): Promise<WorkoutSession> {
    return this.sessions.start(userId, input);
  }

  @Mutation('completeSession')
  @UseGuards(AuthenticatedGuard)
  complete(
    @CurrentUserId() userId: string,
    @Args('id') id: string,
    @Args('notes') notes: unknown,
  ): Promise<WorkoutSession> {
    return this.sessions.complete(userId, id, notes);
  }

  @Mutation('discardSession')
  @UseGuards(AuthenticatedGuard)
  discard(@CurrentUserId() userId: string, @Args('id') id: string): Promise<boolean> {
    return this.sessions.discard(userId, id);
  }

  @Mutation('logPastWorkout')
  @UseGuards(AuthenticatedGuard)
  logPast(@CurrentUserId() userId: string, @Args('input') input: unknown): Promise<WorkoutSession> {
    return this.sessions.logPast(userId, input);
  }

  @Mutation('deleteSession')
  @UseGuards(AuthenticatedGuard)
  delete(@CurrentUserId() userId: string, @Args('id') id: string): Promise<boolean> {
    return this.sessions.delete(userId, id);
  }

  // ----- editing an active workout

  @Mutation('addSessionExercise')
  @UseGuards(AuthenticatedGuard)
  addExercise(
    @CurrentUserId() userId: string,
    @Args('sessionId') sessionId: string,
    @Args('exerciseId') exerciseId: string,
  ): Promise<WorkoutSession> {
    return this.sessions.addExercise(userId, sessionId, exerciseId);
  }

  @Mutation('removeSessionExercise')
  @UseGuards(AuthenticatedGuard)
  removeExercise(
    @CurrentUserId() userId: string,
    @Args('sessionId') sessionId: string,
    @Args('exerciseId') exerciseId: string,
  ): Promise<WorkoutSession> {
    return this.sessions.removeExercise(userId, sessionId, exerciseId);
  }

  @Mutation('logSet')
  @UseGuards(AuthenticatedGuard)
  logSet(
    @CurrentUserId() userId: string,
    @Args('sessionId') sessionId: string,
    @Args('exerciseId') exerciseId: string,
    @Args('input') input: unknown,
  ): Promise<WorkoutSession> {
    return this.sessions.logSet(userId, sessionId, exerciseId, input);
  }

  @Mutation('updateSet')
  @UseGuards(AuthenticatedGuard)
  updateSet(
    @CurrentUserId() userId: string,
    @Args('sessionId') sessionId: string,
    @Args('setId') setId: string,
    @Args('input') input: unknown,
  ): Promise<WorkoutSession> {
    return this.sessions.updateSet(userId, sessionId, setId, input);
  }

  @Mutation('deleteSet')
  @UseGuards(AuthenticatedGuard)
  deleteSet(
    @CurrentUserId() userId: string,
    @Args('sessionId') sessionId: string,
    @Args('setId') setId: string,
  ): Promise<WorkoutSession> {
    return this.sessions.deleteSet(userId, sessionId, setId);
  }

  // ----- fields

  @ResolveField('plan')
  plan(@Parent() session: WorkoutSession): Promise<WorkoutPlan | null> | null {
    return session.planId ? this.plans.getAny(session.userId, session.planId) : null;
  }

  @ResolveField('exercises')
  exercises(@Parent() session: WorkoutSession): SessionExercise[] {
    return [...session.exercises].sort((a, b) => a.order - b.order);
  }

  @ResolveField('totalVolumeKg')
  totalVolumeKg(@Parent() session: WorkoutSession): number {
    return totalVolumeKg(session.exercises);
  }

  @ResolveField('totalSets')
  totalSets(@Parent() session: WorkoutSession): number {
    return totalSets(session.exercises);
  }

  @ResolveReference()
  resolveReference(reference: { id: string }, context: object): Promise<WorkoutSession | null> | null {
    const userId = userIdFromContext(context);
    return userId ? this.sessions.get(userId, reference.id) : null;
  }
}

/** SessionExercise.exercise is an entity reference resolved by catalog-service. */
@Resolver('SessionExercise')
export class SessionExerciseResolver {
  @ResolveField('exercise')
  exercise(@Parent() item: SessionExercise): { __typename: 'Exercise'; id: string } {
    return { __typename: 'Exercise', id: item.exerciseId };
  }
}
