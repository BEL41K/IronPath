import { useQuery } from '@apollo/client/react';
import { ActiveSessionQuery } from '@/api/training';
import { useNow } from './useNow';

/** "Workout in progress" indicator for the shell; shares the ActiveSession cache entry with /workout. */
export function useActiveSessionBanner() {
  const { data } = useQuery(ActiveSessionQuery, { fetchPolicy: 'cache-and-network' });
  const session = data?.activeSession ?? null;
  const now = useNow(1000, Boolean(session));
  return {
    active: Boolean(session),
    name: session?.name ?? '',
    elapsedSec: session ? (now - Date.parse(session.startedAt)) / 1000 : 0,
  };
}
