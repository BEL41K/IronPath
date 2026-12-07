import { useApolloClient } from '@apollo/client/react';
import { useEffect, useState } from 'react';
import { SessionRecordsQuery } from '@/api/training';
import type { SessionRecordsQuery as SessionRecordsData } from '@/generated/graphql';

export type SessionRecord = NonNullable<SessionRecordsData['session']>['newRecords'][number];

const ATTEMPTS = 3;
const INTERVAL_MS = 1000;

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * New records of a just-completed workout (ФТ-14). stats-service builds them from the
 * WorkoutCompleted event, i.e. eventually (НФТ-02 ≤ 3 s), so the field is polled 3 × 1 s and the
 * UI shows "считаем рекорды…" meanwhile.
 */
export function useSessionRecords(sessionId: string | null) {
  const client = useApolloClient();
  const [result, setResult] = useState<{ sessionId: string; records: SessionRecord[] } | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    void (async () => {
      let records: SessionRecord[] = [];
      for (let attempt = 0; attempt < ATTEMPTS && !cancelled; attempt += 1) {
        await sleep(INTERVAL_MS);
        if (cancelled) return;
        try {
          const { data } = await client.query({
            query: SessionRecordsQuery,
            variables: { id: sessionId },
            fetchPolicy: 'network-only',
          });
          records = data?.session?.newRecords ?? [];
        } catch {
          records = [];
        }
        if (records.length > 0) break;
      }
      if (!cancelled) setResult({ sessionId, records });
    })();
    return () => {
      cancelled = true;
    };
  }, [client, sessionId]);

  const ready = result !== null && result.sessionId === sessionId;
  return { pending: Boolean(sessionId) && !ready, records: ready ? result.records : [] };
}
