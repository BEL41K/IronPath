import { useMutation, useQuery } from '@apollo/client/react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import {
  CreatePlanMutation,
  DeletePlanMutation,
  DuplicatePlanMutation,
  MyPlansQuery,
  PlanQuery,
  UpdatePlanMutation,
} from '@/api/training';
import type { ExerciseFieldsFragment, PlanFieldsFragment, PlanInput } from '@/generated/graphql';
import { errorMessage } from '@/lib/errors';
import { parseDecimal } from '@/lib/format';
import { PLAN_COLORS } from '@/lib/labels';
import { useStartWorkout } from './useStartWorkout';

export interface PlanExerciseDraft {
  key: string;
  exercise: Pick<ExerciseFieldsFragment, 'id' | 'name' | 'muscleGroup' | 'equipment'>;
  targetSets: string;
  targetReps: string;
  targetWeightKg: string;
  restSeconds: string;
  notes: string;
}

export interface PlanDraft {
  name: string;
  description: string;
  color: string;
  exercises: PlanExerciseDraft[];
}

let draftKey = 0;
const nextKey = () => `pe-${(draftKey += 1)}`;

function fromPlan(plan: PlanFieldsFragment): PlanDraft {
  return {
    name: plan.name,
    description: plan.description ?? '',
    color: plan.color ?? PLAN_COLORS[0],
    exercises: [...plan.exercises]
      .sort((a, b) => a.order - b.order)
      .map((e) => ({
        key: nextKey(),
        exercise: e.exercise,
        targetSets: String(e.targetSets),
        targetReps: String(e.targetReps),
        targetWeightKg: e.targetWeightKg == null ? '' : String(e.targetWeightKg).replace('.', ','),
        restSeconds: String(e.restSeconds),
        notes: e.notes ?? '',
      })),
  };
}

const EMPTY: PlanDraft = { name: '', description: '', color: PLAN_COLORS[0], exercises: [] };

function intIn(raw: string, min: number, max: number): number | null {
  const n = parseDecimal(raw);
  return n !== null && Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** Client-side mirror of training-service planInputSchema; returns an error text or the input. */
function toInput(draft: PlanDraft): { error: string } | { input: PlanInput } {
  const name = draft.name.trim();
  if (!name) return { error: 'Введите название плана' };
  if (name.length > 80) return { error: 'Название — не длиннее 80 символов' };
  const exercises: PlanInput['exercises'] = [];
  for (const [i, e] of draft.exercises.entries()) {
    const label = `«${e.exercise.name}» (№${i + 1})`;
    const targetSets = intIn(e.targetSets, 1, 20);
    if (targetSets === null) return { error: `${label}: подходов от 1 до 20` };
    const targetReps = intIn(e.targetReps, 1, 100);
    if (targetReps === null) return { error: `${label}: повторов от 1 до 100` };
    const restSeconds = intIn(e.restSeconds, 0, 1800);
    if (restSeconds === null) return { error: `${label}: отдых от 0 до 1800 секунд` };
    const weight = e.targetWeightKg.trim() === '' ? null : parseDecimal(e.targetWeightKg);
    if (weight !== null && (weight < 0 || weight > 1000)) return { error: `${label}: вес от 0 до 1000 кг` };
    if (e.targetWeightKg.trim() !== '' && weight === null) return { error: `${label}: некорректный вес` };
    exercises.push({
      exerciseId: e.exercise.id,
      targetSets,
      targetReps,
      targetWeightKg: weight,
      restSeconds,
      notes: e.notes.trim() || null,
    });
  }
  return {
    input: { name, description: draft.description.trim() || null, color: draft.color, exercises },
  };
}

/** Controller of /plans/new and /plans/:id: draft state, validation, create/update/duplicate/delete. */
export function usePlanEditor(planId: string | undefined) {
  const navigate = useNavigate();
  const isNew = !planId;
  const query = useQuery(PlanQuery, { variables: { id: planId ?? '' }, skip: isNew });
  const plan = query.data?.plan ?? null;
  const initial = useMemo(() => (plan ? fromPlan(plan) : EMPTY), [plan]);

  // The draft starts from the loaded plan; edits are kept per plan id.
  const [edited, setEdited] = useState<{ planId: string | undefined; draft: PlanDraft } | null>(null);
  const draft: PlanDraft = edited && edited.planId === planId ? edited.draft : initial;
  const dirty = edited !== null && edited.planId === planId;
  const [error, setError] = useState<string | null>(null);

  const [createMutation, createState] = useMutation(CreatePlanMutation, {
    update(cache, { data }) {
      if (!data) return;
      cache.updateQuery({ query: MyPlansQuery }, (prev) =>
        prev ? { ...prev, myPlans: [...prev.myPlans, data.createPlan] } : prev,
      );
    },
  });
  const [updateMutation, updateState] = useMutation(UpdatePlanMutation);
  const [duplicateMutation, duplicateState] = useMutation(DuplicatePlanMutation, {
    update(cache, { data }) {
      if (!data) return;
      cache.updateQuery({ query: MyPlansQuery }, (prev) =>
        prev ? { ...prev, myPlans: [...prev.myPlans, data.duplicatePlan] } : prev,
      );
    },
  });
  const [deleteMutation, deleteState] = useMutation(DeletePlanMutation);
  const { start, starting } = useStartWorkout();

  function change(update: (d: PlanDraft) => PlanDraft) {
    setError(null);
    setEdited({ planId, draft: update(draft) });
  }

  function updateExercise(key: string, patch: Partial<PlanExerciseDraft>) {
    change((d) => ({ ...d, exercises: d.exercises.map((e) => (e.key === key ? { ...e, ...patch } : e)) }));
  }

  function move(key: string, delta: -1 | 1) {
    change((d) => {
      const index = d.exercises.findIndex((e) => e.key === key);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= d.exercises.length) return d;
      const exercises = [...d.exercises];
      [exercises[index], exercises[target]] = [exercises[target], exercises[index]];
      return { ...d, exercises };
    });
  }

  function addExercise(exercise: ExerciseFieldsFragment) {
    change((d) => ({
      ...d,
      exercises: [
        ...d.exercises,
        {
          key: nextKey(),
          exercise,
          targetSets: '3',
          targetReps: '10',
          targetWeightKg: '',
          restSeconds: '90',
          notes: '',
        },
      ],
    }));
  }

  async function save(): Promise<void> {
    const result = toInput(draft);
    if ('error' in result) {
      setError(result.error);
      return;
    }
    try {
      if (isNew) {
        const { data } = await createMutation({ variables: { input: result.input } });
        if (!data) return;
        toast.success('План создан');
        setEdited(null);
        navigate(`/plans/${data.createPlan.id}`, { replace: true });
      } else {
        await updateMutation({ variables: { id: planId, input: result.input } });
        toast.success('План сохранён');
        setEdited(null);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function duplicate() {
    if (!planId) return;
    try {
      const { data } = await duplicateMutation({ variables: { id: planId } });
      if (!data) return;
      toast.success('Копия создана');
      navigate(`/plans/${data.duplicatePlan.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function remove() {
    if (!planId) return;
    try {
      await deleteMutation({
        variables: { id: planId },
        update(cache) {
          cache.updateQuery({ query: MyPlansQuery }, (prev) =>
            prev ? { ...prev, myPlans: prev.myPlans.filter((p) => p.id !== planId) } : prev,
          );
        },
      });
      toast('План удалён');
      navigate('/plans', { replace: true });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return {
    isNew,
    loading: !isNew && query.loading && !query.data,
    notFound: !isNew && !query.loading && !query.error && !plan,
    loadError: query.error,
    draft,
    dirty,
    error,
    saving: createState.loading || updateState.loading,
    busy: duplicateState.loading || deleteState.loading || starting,
    setName: (name: string) => change((d) => ({ ...d, name })),
    setDescription: (description: string) => change((d) => ({ ...d, description })),
    setColor: (color: string) => change((d) => ({ ...d, color })),
    updateExercise,
    removeExercise: (key: string) =>
      change((d) => ({ ...d, exercises: d.exercises.filter((e) => e.key !== key) })),
    move,
    addExercise,
    save,
    duplicate,
    remove,
    start: () => planId && start({ planId }),
  };
}
