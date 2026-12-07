import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { LogPastWorkoutMutation, MyPlansQuery } from '@/api/training';
import type { ExerciseFieldsFragment, PastWorkoutInput } from '@/generated/graphql';
import { errorMessage } from '@/lib/errors';
import { parseDecimal, toDateScalar } from '@/lib/format';

export interface PastSetDraft {
  key: string;
  weightKg: string;
  reps: string;
}

export interface PastExerciseDraft {
  key: string;
  exercise: Pick<ExerciseFieldsFragment, 'id' | 'name' | 'muscleGroup' | 'equipment'>;
  sets: PastSetDraft[];
}

let counter = 0;
const key = () => `past-${(counter += 1)}`;
const emptySet = (weightKg = '', reps = ''): PastSetDraft => ({ key: key(), weightKg, reps });

/** Controller of /history/new (ФТ-09: a workout logged after the fact, created already COMPLETED). */
export function useLogPastWorkout() {
  const navigate = useNavigate();
  const plans = useQuery(MyPlansQuery, { fetchPolicy: 'cache-first' });
  const [mutate, { loading }] = useMutation(LogPastWorkoutMutation, {
    update(cache) {
      for (const fieldName of ['mySessions', 'statsOverview', 'personalRecords', 'activityCalendar'])
        cache.evict({ id: 'ROOT_QUERY', fieldName });
      cache.gc();
    },
  });

  const [name, setName] = useState('Тренировка');
  const [planId, setPlanId] = useState('');
  const [date, setDate] = useState(() => toDateScalar(new Date()));
  const [time, setTime] = useState('18:00');
  const [durationMin, setDurationMin] = useState('60');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<PastExerciseDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [today] = useState(() => toDateScalar(new Date()));

  const planList = plans.data?.myPlans ?? [];

  function choosePlan(id: string) {
    setPlanId(id);
    const plan = planList.find((p) => p.id === id);
    if (!plan) return;
    setName(plan.name);
    setExercises(
      [...plan.exercises]
        .sort((a, b) => a.order - b.order)
        .map((e) => ({
          key: key(),
          exercise: e.exercise,
          sets: Array.from({ length: e.targetSets }, () =>
            emptySet(e.targetWeightKg == null ? '' : String(e.targetWeightKg), String(e.targetReps)),
          ),
        })),
    );
  }

  function addExercise(exercise: ExerciseFieldsFragment) {
    setExercises((list) => [...list, { key: key(), exercise, sets: [emptySet()] }]);
  }

  function updateSet(exerciseKey: string, setKey: string, patch: Partial<PastSetDraft>) {
    setExercises((list) =>
      list.map((e) =>
        e.key === exerciseKey
          ? { ...e, sets: e.sets.map((s) => (s.key === setKey ? { ...s, ...patch } : s)) }
          : e,
      ),
    );
  }

  function addSet(exerciseKey: string) {
    setExercises((list) =>
      list.map((e) => {
        if (e.key !== exerciseKey) return e;
        const last = e.sets.at(-1);
        return { ...e, sets: [...e.sets, emptySet(last?.weightKg, last?.reps)] };
      }),
    );
  }

  function removeSet(exerciseKey: string, setKey: string) {
    setExercises((list) =>
      list.map((e) => (e.key === exerciseKey ? { ...e, sets: e.sets.filter((s) => s.key !== setKey) } : e)),
    );
  }

  function toInput(): { error: string } | { input: PastWorkoutInput } {
    if (!name.trim()) return { error: 'Введите название' };
    const startedAt = new Date(`${date}T${time || '00:00'}`);
    if (Number.isNaN(startedAt.getTime())) return { error: 'Укажите дату и время' };
    if (startedAt.getTime() > Date.now()) return { error: 'Дата тренировки не может быть в будущем' };
    const minutes = parseDecimal(durationMin);
    if (minutes === null || !Number.isInteger(minutes) || minutes < 1 || minutes > 600)
      return { error: 'Длительность — от 1 до 600 минут' };
    if (exercises.length === 0) return { error: 'Добавьте хотя бы одно упражнение' };
    const result: PastWorkoutInput['exercises'] = [];
    for (const e of exercises) {
      const sets = [];
      for (const s of e.sets) {
        const reps = parseDecimal(s.reps);
        const weight = s.weightKg.trim() === '' ? 0 : parseDecimal(s.weightKg);
        if (reps === null || !Number.isInteger(reps) || reps < 1 || reps > 1000)
          return { error: `«${e.exercise.name}»: укажите повторы` };
        if (weight === null || weight < 0 || weight > 1000)
          return { error: `«${e.exercise.name}»: некорректный вес` };
        sets.push({ reps, weightKg: weight, completed: true });
      }
      result.push({ exerciseId: e.exercise.id, sets });
    }
    return {
      input: {
        name: name.trim(),
        planId: planId || null,
        startedAt: startedAt.toISOString(),
        durationMin: minutes,
        notes: notes.trim() || null,
        exercises: result,
      },
    };
  }

  async function submit() {
    const built = toInput();
    if ('error' in built) {
      setError(built.error);
      return;
    }
    setError(null);
    try {
      const { data } = await mutate({ variables: { input: built.input } });
      if (!data) return;
      toast.success('Тренировка добавлена в историю');
      navigate(`/history/${data.logPastWorkout.id}`, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return {
    fields: { name, planId, date, time, durationMin, notes },
    today,
    setName,
    choosePlan,
    setDate,
    setTime,
    setDurationMin,
    setNotes,
    plans: planList,
    exercises,
    addExercise,
    removeExercise: (k: string) => setExercises((list) => list.filter((e) => e.key !== k)),
    addSet,
    updateSet,
    removeSet,
    error,
    saving: loading,
    submit,
  };
}
