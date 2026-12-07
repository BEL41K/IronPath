import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  ActiveSessionQuery,
  AddSessionExerciseMutation,
  CompleteSessionMutation,
  DeleteSetMutation,
  DiscardSessionMutation,
  LastPerformanceQuery,
  LogSetMutation,
  RemoveSessionExerciseMutation,
  UpdateSetMutation,
} from '@/api/training';
import type {
  ExerciseFieldsFragment,
  LastPerformanceQuery as LastPerformanceData,
} from '@/generated/graphql';
import { errorCode, errorMessage } from '@/lib/errors';
import { useNow } from './useNow';
import { useRestTimer } from './useRestTimer';
import {
  appendExercise,
  appendSet,
  dropExercise,
  isPendingSet,
  nextSetValues,
  patchSet,
  removeSet,
  type Session,
  type SessionExercise,
  type SetValues,
  tempId,
  type WorkoutSet,
} from './workout-model';

export type LastPerformance = NonNullable<LastPerformanceData['lastPerformance']>;

/** Every edit of the active workout goes through SerialLink (see lib/apollo.ts). */
const SERIAL = { serial: true } as const;

/** Stats queries are refreshed when a workout is completed or discarded. */
const AFTER_FINISH_FIELDS = [
  'mySessions',
  'statsOverview',
  'personalRecords',
  'weeklySummaries',
  'muscleDistribution',
  'activityCalendar',
  'exerciseProgress',
  'lastPerformance',
  'mySchedule',
] as const;

/** "Last time" hint (ФТ-08): lastPerformance for every exercise of the workout, cache-first. */
function useLastPerformances(exerciseIds: readonly string[]): Record<string, LastPerformance | null> {
  const client = useApolloClient();
  const key = exerciseIds.join(',');
  const [byId, setById] = useState<Record<string, LastPerformance | null>>({});

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    void Promise.all(
      key.split(',').map((exerciseId) =>
        client
          .query({ query: LastPerformanceQuery, variables: { exerciseId } })
          .then((r) => [exerciseId, r.data?.lastPerformance ?? null] as const)
          .catch(() => [exerciseId, null] as const),
      ),
    ).then((entries) => {
      if (!cancelled) setById(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [client, key]);

  return byId;
}

/**
 * Controller (ViewModel) of the /workout screen. Owns the active session in the Apollo cache,
 * turns user intents into mutations with optimistic responses (the UI reacts instantly, the
 * server receives the edits strictly in order) and drives the rest timer and the summary.
 */
export function useActiveWorkout() {
  const client = useApolloClient();
  const query = useQuery(ActiveSessionQuery, { fetchPolicy: 'cache-and-network' });
  const session = query.data?.activeSession ?? null;
  const rest = useRestTimer();
  const now = useNow(1000, Boolean(session));
  const lastPerformance = useLastPerformances(session?.exercises.map((e) => e.exercise.id) ?? []);
  const [finished, setFinished] = useState<Session | null>(null);

  const [logSetMutation] = useMutation(LogSetMutation);
  const [updateSetMutation] = useMutation(UpdateSetMutation);
  const [deleteSetMutation] = useMutation(DeleteSetMutation);
  const [addExerciseMutation] = useMutation(AddSessionExerciseMutation);
  const [removeExerciseMutation] = useMutation(RemoveSessionExerciseMutation);
  const [completeMutation, completeState] = useMutation(CompleteSessionMutation);
  const [discardMutation, discardState] = useMutation(DiscardSessionMutation);

  /** Latest state including not yet confirmed optimistic edits. */
  const current = useCallback(
    (): Session | null =>
      client.cache.readQuery({ query: ActiveSessionQuery, optimistic: true })?.activeSession ?? null,
    [client],
  );

  const fail = useCallback(
    (error: unknown) => {
      toast.error(errorMessage(error));
      const code = errorCode(error);
      if (code === 'CONFLICT' || code === 'NOT_FOUND' || code === 'BAD_USER_INPUT') void query.refetch();
    },
    [query],
  );

  const clearActive = useCallback(() => {
    client.cache.writeQuery({
      query: ActiveSessionQuery,
      data: { __typename: 'Query', activeSession: null },
    });
    for (const fieldName of AFTER_FINISH_FIELDS) client.cache.evict({ id: 'ROOT_QUERY', fieldName });
    client.cache.gc();
  }, [client]);

  // ----- sets

  function toggleSet(exercise: SessionExercise, set: WorkoutSet, values: SetValues) {
    const s = current();
    if (!s || isPendingSet(set)) return;
    const completed = !set.completed;
    void updateSetMutation({
      variables: { sessionId: s.id, setId: set.id, input: { ...values, completed } },
      optimisticResponse: {
        __typename: 'Mutation',
        updateSet: patchSet(s, set.id, { ...values, completed }),
      },
      context: SERIAL,
    }).catch(fail);
    if (completed) rest.start(exercise.restSeconds, exercise.exercise.name);
  }

  function updateSetValues(set: WorkoutSet, values: SetValues) {
    const s = current();
    if (!s || isPendingSet(set)) return;
    if (set.reps === values.reps && set.weightKg === values.weightKg) return;
    void updateSetMutation({
      variables: { sessionId: s.id, setId: set.id, input: { ...values, completed: set.completed } },
      optimisticResponse: { __typename: 'Mutation', updateSet: patchSet(s, set.id, values) },
      context: SERIAL,
    }).catch(fail);
  }

  function addSet(exerciseId: string, previous = lastPerformance[exerciseId]?.sets) {
    const s = current();
    const exercise = s?.exercises.find((e) => e.exercise.id === exerciseId);
    if (!s || !exercise) return;
    const values = nextSetValues(exercise, previous);
    const optimisticSet: WorkoutSet = {
      __typename: 'WorkoutSet',
      id: tempId(),
      ...values,
      completed: false,
      rpe: null,
    };
    void logSetMutation({
      variables: { sessionId: s.id, exerciseId, input: { ...values, completed: false } },
      optimisticResponse: { __typename: 'Mutation', logSet: appendSet(s, exerciseId, optimisticSet) },
      context: SERIAL,
    }).catch(fail);
  }

  function deleteSet(set: WorkoutSet) {
    const s = current();
    if (!s || isPendingSet(set)) return;
    void deleteSetMutation({
      variables: { sessionId: s.id, setId: set.id },
      optimisticResponse: { __typename: 'Mutation', deleteSet: removeSet(s, set.id) },
      context: SERIAL,
    }).catch(fail);
  }

  // ----- exercises

  function addExercise(exercise: ExerciseFieldsFragment) {
    const s = current();
    if (!s) return;
    if (s.exercises.some((e) => e.exercise.id === exercise.id)) {
      toast.info('Это упражнение уже есть в тренировке');
      return;
    }
    void addExerciseMutation({
      variables: { sessionId: s.id, exerciseId: exercise.id },
      optimisticResponse: { __typename: 'Mutation', addSessionExercise: appendExercise(s, exercise) },
      context: SERIAL,
    })
      .then(async () => {
        // A new exercise starts with one set prefilled from "last time".
        const previous = await client
          .query({ query: LastPerformanceQuery, variables: { exerciseId: exercise.id } })
          .then((r) => r.data?.lastPerformance?.sets)
          .catch(() => undefined);
        addSet(exercise.id, previous);
      })
      .catch(fail);
  }

  function removeExercise(exerciseId: string) {
    const s = current();
    if (!s) return;
    void removeExerciseMutation({
      variables: { sessionId: s.id, exerciseId },
      optimisticResponse: { __typename: 'Mutation', removeSessionExercise: dropExercise(s, exerciseId) },
      context: SERIAL,
    }).catch(fail);
  }

  // ----- lifecycle

  async function complete(notes: string): Promise<boolean> {
    const s = current();
    if (!s) return false;
    try {
      const { data } = await completeMutation({
        variables: { id: s.id, notes: notes.trim() || null },
        context: SERIAL,
      });
      if (!data) return false;
      rest.skip();
      setFinished(data.completeSession);
      clearActive();
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }

  async function discard(): Promise<boolean> {
    const s = current();
    if (!s) return false;
    try {
      await discardMutation({ variables: { id: s.id }, context: SERIAL });
      rest.skip();
      clearActive();
      toast('Тренировка отменена');
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  }

  return {
    session,
    loading: query.loading && !query.data,
    error: query.error,
    refetch: () => void query.refetch(),
    elapsedSec: session ? Math.max(0, (now - Date.parse(session.startedAt)) / 1000) : 0,
    lastPerformance,
    rest,
    finished,
    closeSummary: () => setFinished(null),
    completing: completeState.loading,
    discarding: discardState.loading,
    toggleSet,
    updateSetValues,
    addSet,
    deleteSet,
    addExercise,
    removeExercise,
    complete,
    discard,
  };
}

export type ActiveWorkoutController = ReturnType<typeof useActiveWorkout>;
