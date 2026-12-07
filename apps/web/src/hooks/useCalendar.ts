import { useMutation, useQuery } from '@apollo/client/react';
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { useState } from 'react';
import { toast } from 'sonner';
import { MyPlansQuery, ScheduleQuery, SchedulePlanMutation, UnscheduleMutation } from '@/api/training';
import type { MyScheduleQuery } from '@/generated/graphql';
import { errorMessage } from '@/lib/errors';
import { toDateScalar } from '@/lib/format';
import { useStartWorkout } from './useStartWorkout';

export type CalendarView = 'month' | 'week';
export type ScheduleEntry = MyScheduleQuery['mySchedule'][number];

const WEEK = { weekStartsOn: 1 } as const;

/** Controller of /calendar (ФТ-06): visible range, schedule entries, assign / cancel / start. */
export function useCalendar() {
  const [view, setView] = useState<CalendarView>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const rangeStart = view === 'month' ? startOfWeek(startOfMonth(cursor), WEEK) : startOfWeek(cursor, WEEK);
  const rangeEnd = view === 'month' ? endOfWeek(endOfMonth(cursor), WEEK) : endOfWeek(cursor, WEEK);
  const days = eachDayOfInterval({ start: rangeStart, end: rangeEnd });
  const variables = { from: toDateScalar(rangeStart), to: toDateScalar(rangeEnd) };

  const schedule = useQuery(ScheduleQuery, { variables, fetchPolicy: 'cache-and-network' });
  const plans = useQuery(MyPlansQuery, { fetchPolicy: 'cache-first' });
  const [scheduleMutation, scheduleState] = useMutation(SchedulePlanMutation, {
    refetchQueries: [{ query: ScheduleQuery, variables }],
    awaitRefetchQueries: true,
  });
  const [unscheduleMutation, unscheduleState] = useMutation(UnscheduleMutation, {
    refetchQueries: [{ query: ScheduleQuery, variables }],
    awaitRefetchQueries: true,
  });
  const { start, starting } = useStartWorkout();

  const entries = schedule.data?.mySchedule ?? [];
  const byDay = new Map<string, ScheduleEntry[]>();
  for (const entry of entries) byDay.set(entry.date, [...(byDay.get(entry.date) ?? []), entry]);

  async function assign(planId: string, date: string) {
    try {
      await scheduleMutation({ variables: { planId, date } });
      toast.success('План назначен');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function cancel(id: string) {
    try {
      await unscheduleMutation({ variables: { id } });
      toast('Запись удалена из календаря');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const step = (delta: 1 | -1) =>
    setCursor((c) => (view === 'month' ? addMonths(c, delta) : addWeeks(c, delta)));

  return {
    view,
    setView,
    cursor,
    days,
    today: toDateScalar(new Date()),
    byDay,
    loading: schedule.loading && !schedule.data,
    error: schedule.error,
    refetch: () => void schedule.refetch(),
    plans: plans.data?.myPlans ?? [],
    prev: () => step(-1),
    next: () => step(1),
    goToday: () => setCursor(new Date()),
    selectedDay,
    selectDay: setSelectedDay,
    assign,
    cancel,
    busy: scheduleState.loading || unscheduleState.loading,
    starting,
    startEntry: (id: string) => start({ scheduledWorkoutId: id }),
  };
}
