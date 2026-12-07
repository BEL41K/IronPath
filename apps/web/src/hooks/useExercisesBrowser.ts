import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CreateCustomExerciseMutation, DeleteCustomExerciseMutation, ExercisesQuery } from '@/api/catalog';
import { ExerciseProgressQuery, PersonalRecordsQuery } from '@/api/stats';
import type {
  CreateExerciseInput,
  Equipment,
  ExerciseFieldsFragment,
  MuscleGroup,
} from '@/generated/graphql';
import { errorMessage } from '@/lib/errors';
import { useDebouncedValue } from './useDebouncedValue';

/**
 * Controller of /exercises (ФТ-03, ФТ-04): server-side search and filters, details panel with the
 * user's records and a progress mini-chart, custom exercise creation and deletion.
 */
export function useExercisesBrowser() {
  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | null>(null);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [selected, setSelected] = useState<ExerciseFieldsFragment | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());

  const filter = {
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(muscleGroup ? { muscleGroup } : {}),
    ...(equipment ? { equipment } : {}),
  };
  const list = useQuery(ExercisesQuery, { variables: { filter }, fetchPolicy: 'cache-and-network' });

  const records = useQuery(PersonalRecordsQuery, { skip: !selected, fetchPolicy: 'cache-and-network' });
  const progress = useQuery(ExerciseProgressQuery, {
    skip: !selected,
    variables: { exerciseId: selected?.id ?? '', days: 180 },
    fetchPolicy: 'cache-and-network',
  });

  const [createMutation, createState] = useMutation(CreateCustomExerciseMutation, {
    // Every cached catalog list (this screen's filters, the pickers) must include the new exercise.
    update(cache) {
      cache.evict({ id: 'ROOT_QUERY', fieldName: 'exercises' });
      cache.gc();
    },
  });
  const [deleteMutation, deleteState] = useMutation(DeleteCustomExerciseMutation);

  async function create(input: CreateExerciseInput): Promise<string | null> {
    try {
      const { data } = await createMutation({ variables: { input } });
      if (data) toast.success(`Упражнение «${data.createCustomExercise.name}» создано`);
      return null;
    } catch (e) {
      return errorMessage(e);
    }
  }

  async function remove(exercise: ExerciseFieldsFragment) {
    try {
      await deleteMutation({
        variables: { id: exercise.id },
        update(cache) {
          cache.evict({ id: cache.identify({ __typename: 'Exercise', id: exercise.id }) });
          cache.gc();
        },
      });
      setSelected(null);
      toast('Упражнение удалено');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return {
    search,
    setSearch,
    muscleGroup,
    setMuscleGroup,
    equipment,
    setEquipment,
    resetFilters: () => {
      setSearch('');
      setMuscleGroup(null);
      setEquipment(null);
    },
    exercises: list.data?.exercises ?? [],
    loading: list.loading && !list.data,
    error: list.error,
    refetch: () => void list.refetch(),
    selected,
    select: setSelected,
    selectedRecords: (records.data?.personalRecords ?? []).filter((r) => r.exercise.id === selected?.id),
    selectedProgress: progress.data?.exerciseProgress ?? [],
    detailsLoading: (records.loading && !records.data) || (progress.loading && !progress.data),
    create,
    creating: createState.loading,
    remove,
    deleting: deleteState.loading,
  };
}
