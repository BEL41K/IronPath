import { useQuery } from '@apollo/client/react';
import { addDays } from 'date-fns';
import { useState } from 'react';
import { MyPlansQuery, ScheduleQuery } from '@/api/training';
import { toDateScalar } from '@/lib/format';
import { useStartWorkout } from './useStartWorkout';

/** Controller of the "no active workout" state of /workout: plans and today's schedule to start from. */
export function useWorkoutLauncher(skip: boolean) {
  const [today] = useState(() => toDateScalar(new Date()));
  const [tomorrow] = useState(() => toDateScalar(addDays(new Date(), 1)));
  const plans = useQuery(MyPlansQuery, { skip, fetchPolicy: 'cache-and-network' });
  const schedule = useQuery(ScheduleQuery, {
    skip,
    variables: { from: today, to: tomorrow },
    fetchPolicy: 'cache-and-network',
  });
  const { start, starting } = useStartWorkout();

  return {
    plans: plans.data?.myPlans ?? [],
    todays: (schedule.data?.mySchedule ?? []).filter((e) => e.date === today && e.status === 'PLANNED'),
    loading: (plans.loading && !plans.data) || (schedule.loading && !schedule.data),
    starting,
    startEmpty: () => start({}),
    startPlan: (planId: string) => start({ planId }),
    startScheduled: (scheduledWorkoutId: string) => start({ scheduledWorkoutId }),
  };
}
