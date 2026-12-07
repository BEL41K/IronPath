import { useMutation, useQuery } from '@apollo/client/react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { DeleteSessionMutation, HistoryQuery, SessionQuery } from '@/api/training';
import { errorMessage } from '@/lib/errors';

const PAGE_SIZE = 10;

/** Stats derived from a deleted workout are recomputed by stats-service (WorkoutDeleted). */
const STATS_FIELDS = [
  'statsOverview',
  'personalRecords',
  'weeklySummaries',
  'muscleDistribution',
  'activityCalendar',
  'exerciseProgress',
  'lastPerformance',
  'mySchedule',
] as const;

/** Controller of /history (ФТ-10): limit/offset pages stitched by the cache policy. */
export function useHistory() {
  const query = useQuery(HistoryQuery, {
    variables: { limit: PAGE_SIZE, offset: 0 },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
  });
  const page = query.data?.mySessions;
  const items = page?.items ?? [];

  return {
    items,
    total: page?.total ?? 0,
    loading: query.loading && !query.data,
    loadingMore: query.loading && Boolean(query.data),
    error: query.error,
    refetch: () => void query.refetch(),
    hasMore: page ? items.length < page.total : false,
    loadMore: () => void query.fetchMore({ variables: { offset: items.length, limit: PAGE_SIZE } }),
  };
}

/** Controller of /history/:id: details with records and deletion. */
export function useSessionDetail(id: string) {
  const navigate = useNavigate();
  const query = useQuery(SessionQuery, { variables: { id }, fetchPolicy: 'cache-and-network' });
  const [deleteMutation, deleteState] = useMutation(DeleteSessionMutation);

  async function remove() {
    try {
      await deleteMutation({
        variables: { id },
        update(cache) {
          cache.evict({ id: cache.identify({ __typename: 'WorkoutSession', id }) });
          cache.evict({ id: 'ROOT_QUERY', fieldName: 'mySessions' });
          for (const fieldName of STATS_FIELDS) cache.evict({ id: 'ROOT_QUERY', fieldName });
          cache.gc();
        },
      });
      toast('Тренировка удалена');
      navigate('/history', { replace: true });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return {
    session: query.data?.session ?? null,
    loading: query.loading && !query.data,
    error: query.error,
    notFound: !query.loading && !query.error && query.data?.session === null,
    remove,
    deleting: deleteState.loading,
  };
}
