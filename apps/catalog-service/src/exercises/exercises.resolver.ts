import { type AuthUser } from '@ironpath/shared';
import { AuthenticatedGuard, CurrentUserId, OptionalUser } from '@ironpath/shared/nest';
import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver, ResolveReference } from '@nestjs/graphql';
import { type Exercise } from './domain/exercise';
import { type ExerciseLoader } from './exercise.loader';
import { ExercisesService } from './exercises.service';

@Resolver('Exercise')
export class ExercisesResolver {
  constructor(private readonly exercises: ExercisesService) {}

  @Query('exercises')
  list(@OptionalUser() caller: AuthUser | null, @Args('filter') filter: unknown): Promise<Exercise[]> {
    return this.exercises.list(caller?.id ?? null, filter);
  }

  @Query('exercise')
  get(@OptionalUser() caller: AuthUser | null, @Args('id') id: string): Promise<Exercise | null> {
    return this.exercises.get(caller?.id ?? null, id);
  }

  @Mutation('createCustomExercise')
  @UseGuards(AuthenticatedGuard)
  create(@CurrentUserId() userId: string, @Args('input') input: unknown): Promise<Exercise> {
    return this.exercises.createCustom(userId, input);
  }

  @Mutation('deleteCustomExercise')
  @UseGuards(AuthenticatedGuard)
  delete(@CurrentUserId() userId: string, @Args('id') id: string): Promise<boolean> {
    return this.exercises.deleteCustom(userId, id);
  }

  /**
   * Entity references from other subgraphs (plans, sessions, records). Federation calls this as
   * (reference, context, info), so the per-request loader is taken from the positional context.
   */
  @ResolveReference()
  resolveReference(
    reference: { id: string },
    context: { exerciseLoader: ExerciseLoader },
  ): Promise<Exercise | null> {
    return context.exerciseLoader.load(reference.id);
  }
}
