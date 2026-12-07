import { EXERCISE_TYPES, MUSCLE_GROUPS } from '@ironpath/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { TRAINING_CONFIG, type TrainingConfig } from '../config';
import { LruCache } from './lru-cache';

const exerciseInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  type: z.enum(EXERCISE_TYPES),
});
export type ExerciseInfo = z.infer<typeof exerciseInfoSchema>;

const entitiesResponseSchema = z.object({
  data: z.object({ _entities: z.array(exerciseInfoSchema.nullable()) }).nullish(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

/**
 * Federation entity lookup: the subgraph resolves references without a per-user visibility filter,
 * so custom exercises of the session owner are found as well. One batched request per event.
 */
const ENTITIES_QUERY = `query ExercisesForEvent($representations: [_Any!]!) {
  _entities(representations: $representations) { ... on Exercise { id name muscleGroup type } }
}`;

const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX_ENTRIES = 1000;
const REQUEST_TIMEOUT_MS = 5_000;

/** The only synchronous service-to-service call besides Federation (SPEC §4.1): training → catalog. */
@Injectable()
export class CatalogClient {
  private readonly cache = new LruCache<string, ExerciseInfo>(CACHE_MAX_ENTRIES, CACHE_TTL_MS);

  constructor(@Inject(TRAINING_CONFIG) private readonly config: TrainingConfig) {}

  /**
   * Exercise data by id. Ids unknown to the catalog (e.g. a deleted custom exercise) are absent from the
   * result; transport and GraphQL errors throw so that the caller retries later.
   */
  async getExercises(ids: readonly string[]): Promise<Map<string, ExerciseInfo>> {
    const result = new Map<string, ExerciseInfo>();
    const missing: string[] = [];
    for (const id of new Set(ids)) {
      const cached = this.cache.get(id);
      if (cached) result.set(id, cached);
      else missing.push(id);
    }
    if (missing.length === 0) return result;

    const response = await fetch(this.config.CATALOG_SERVICE_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: ENTITIES_QUERY,
        variables: { representations: missing.map((id) => ({ __typename: 'Exercise', id })) },
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`catalog-service responded with HTTP ${response.status}`);
    const body = entitiesResponseSchema.parse(await response.json());
    if (body.errors?.length || !body.data) {
      throw new Error(`catalog-service error: ${body.errors?.map((e) => e.message).join('; ') ?? 'no data'}`);
    }
    for (const exercise of body.data._entities) {
      if (!exercise) continue;
      this.cache.set(exercise.id, exercise);
      result.set(exercise.id, exercise);
    }
    return result;
  }
}
