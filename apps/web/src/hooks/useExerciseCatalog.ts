import { useQuery } from '@apollo/client/react';
import { ExercisesQuery } from '@/api/catalog';
import type { ExerciseFieldsFragment } from '@/generated/graphql';

/** The whole catalog (system + own, ~60 items) for pickers; filtered client-side for instant search. */
export function useExerciseCatalog(skip = false) {
  const { data, loading, error } = useQuery(ExercisesQuery, { skip, fetchPolicy: 'cache-first' });
  const exercises: ExerciseFieldsFragment[] = data?.exercises ?? [];
  return { exercises, loading, error };
}
