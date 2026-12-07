import { useMutation, useQuery } from '@apollo/client/react';
import { toast } from 'sonner';
import { DeletePlanMutation, DuplicatePlanMutation, MyPlansQuery } from '@/api/training';
import { errorMessage } from '@/lib/errors';
import { useStartWorkout } from './useStartWorkout';

/** Controller of /plans: list, duplicate, delete (soft), start a workout from a plan. */
export function usePlans() {
  const query = useQuery(MyPlansQuery, { fetchPolicy: 'cache-and-network' });
  const [duplicateMutation] = useMutation(DuplicatePlanMutation, {
    update(cache, { data }) {
      if (!data) return;
      cache.updateQuery({ query: MyPlansQuery }, (prev) =>
        prev ? { ...prev, myPlans: [...prev.myPlans, data.duplicatePlan] } : prev,
      );
    },
  });
  const [deleteMutation, deleteState] = useMutation(DeletePlanMutation);
  const { start, starting } = useStartWorkout();

  async function duplicate(id: string) {
    try {
      const { data } = await duplicateMutation({ variables: { id } });
      if (data) toast.success(`Создана копия «${data.duplicatePlan.name}»`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function remove(id: string): Promise<boolean> {
    try {
      await deleteMutation({
        variables: { id },
        // Soft delete: history still references the plan, so only the list entry goes away.
        update(cache) {
          cache.updateQuery({ query: MyPlansQuery }, (prev) =>
            prev ? { ...prev, myPlans: prev.myPlans.filter((p) => p.id !== id) } : prev,
          );
        },
      });
      toast('План удалён');
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    }
  }

  return {
    plans: query.data?.myPlans ?? [],
    loading: query.loading && !query.data,
    error: query.error,
    refetch: () => void query.refetch(),
    duplicate,
    remove,
    deleting: deleteState.loading,
    starting,
    start: (planId: string) => start({ planId }),
  };
}
