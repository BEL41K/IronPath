import { useQuery } from '@apollo/client/react';
import { addDays, startOfWeek, subWeeks } from 'date-fns';
import { useState } from 'react';
import { DashboardQuery } from '@/api/stats';
import { ActiveSessionQuery } from '@/api/training';
import { toDateScalar } from '@/lib/format';
import { useStartWorkout } from './useStartWorkout';

const UPCOMING_DAYS = 30;
const RECENT_RECORDS = 6;
const UPCOMING_SHOWN = 3;
const STREAK_WEEKS = 8;

/** Controller of the dashboard: one round-trip through the gateway (stats + training subgraphs). */
export function useDashboard() {
  const [today] = useState(() => new Date());
  const from = toDateScalar(today);
  const to = toDateScalar(addDays(today, UPCOMING_DAYS));
  const query = useQuery(DashboardQuery, { variables: { from, to }, fetchPolicy: 'cache-and-network' });
  const active = useQuery(ActiveSessionQuery, { fetchPolicy: 'cache-first' });
  const { start, starting } = useStartWorkout();

  const data = query.data;
  const planned = (data?.mySchedule ?? []).filter((e) => e.status === 'PLANNED' && e.date >= from);
  const nextWorkout = planned[0] ?? null;
  const activity = data?.activityCalendar ?? [];
  // Last weeks (oldest first): was there at least one workout? Drives the streak strip.
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const recentWeeks = Array.from({ length: STREAK_WEEKS }, (_, i) => {
    const start = toDateScalar(subWeeks(weekStart, STREAK_WEEKS - 1 - i));
    const end = toDateScalar(addDays(subWeeks(weekStart, STREAK_WEEKS - 1 - i), 6));
    return activity.some((a) => a.date >= start && a.date <= end && a.workouts > 0);
  });
  const recentRecords = [...(data?.personalRecords ?? [])]
    .sort((a, b) => b.achievedAt.localeCompare(a.achievedAt))
    .slice(0, RECENT_RECORDS);

  return {
    today,
    loading: query.loading && !data,
    error: query.error,
    refetch: () => void query.refetch(),
    overview: data?.statsOverview ?? null,
    activity,
    nextWorkout,
    upcoming: planned.slice(1, 1 + UPCOMING_SHOWN),
    recentWeeks,
    isNextToday: nextWorkout?.date === from,
    recentRecords,
    activeSession: active.data?.activeSession ?? null,
    starting,
    startScheduled: (id: string) => start({ scheduledWorkoutId: id }),
  };
}
