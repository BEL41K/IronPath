import { useQuery } from '@apollo/client/react';
import { addDays } from 'date-fns';
import { useState } from 'react';
import { DashboardQuery } from '@/api/stats';
import { ActiveSessionQuery } from '@/api/training';
import { toDateScalar } from '@/lib/format';
import { useStartWorkout } from './useStartWorkout';

const UPCOMING_DAYS = 30;
const RECENT_RECORDS = 5;

/** Controller of the dashboard: one round-trip through the gateway (stats + training subgraphs). */
export function useDashboard() {
  const [today] = useState(() => new Date());
  const from = toDateScalar(today);
  const to = toDateScalar(addDays(today, UPCOMING_DAYS));
  const query = useQuery(DashboardQuery, { variables: { from, to }, fetchPolicy: 'cache-and-network' });
  const active = useQuery(ActiveSessionQuery, { fetchPolicy: 'cache-first' });
  const { start, starting } = useStartWorkout();

  const data = query.data;
  const nextWorkout = data?.mySchedule.find((e) => e.status === 'PLANNED' && e.date >= from) ?? null;
  const recentRecords = [...(data?.personalRecords ?? [])]
    .sort((a, b) => b.achievedAt.localeCompare(a.achievedAt))
    .slice(0, RECENT_RECORDS);

  return {
    today,
    loading: query.loading && !data,
    error: query.error,
    refetch: () => void query.refetch(),
    overview: data?.statsOverview ?? null,
    activity: data?.activityCalendar ?? [],
    nextWorkout,
    isNextToday: nextWorkout?.date === from,
    recentRecords,
    activeSession: active.data?.activeSession ?? null,
    starting,
    startScheduled: (id: string) => start({ scheduledWorkoutId: id }),
  };
}
