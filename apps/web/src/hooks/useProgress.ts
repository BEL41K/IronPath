import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { ExerciseProgressQuery, ProgressQuery } from '@/api/stats';
import type { ProgressQuery as ProgressData } from '@/generated/graphql';

export type ProgressRecord = ProgressData['personalRecords'][number];

/** Controller of /progress (ФТ-11..13): stats read model from stats-service via the gateway. */
export function useProgress() {
  const query = useQuery(ProgressQuery, { fetchPolicy: 'cache-and-network' });
  const records = query.data?.personalRecords ?? [];

  // Exercises the user has records for: the choices of the per-exercise chart.
  const exerciseOptions = [...new Map(records.map((r) => [r.exercise.id, r.exercise])).values()].sort(
    (a, b) => a.name.localeCompare(b.name, 'ru'),
  );
  const [chosen, setChosen] = useState<string | null>(null);
  const exerciseId = chosen ?? exerciseOptions[0]?.id ?? null;

  const progress = useQuery(ExerciseProgressQuery, {
    variables: { exerciseId: exerciseId ?? '', days: 365 },
    skip: !exerciseId,
    fetchPolicy: 'cache-and-network',
  });

  return {
    loading: query.loading && !query.data,
    error: query.error,
    refetch: () => void query.refetch(),
    overview: query.data?.statsOverview ?? null,
    weekly: query.data?.weeklySummaries ?? [],
    muscles: [...(query.data?.muscleDistribution ?? [])].sort((a, b) => b.volumeKg - a.volumeKg),
    records,
    exerciseOptions,
    exerciseId,
    selectExercise: setChosen,
    exerciseProgress: progress.data?.exerciseProgress ?? [],
    exerciseProgressLoading: progress.loading && !progress.data,
  };
}
