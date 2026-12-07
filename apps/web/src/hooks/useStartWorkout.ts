import { useApolloClient, useMutation } from '@apollo/client/react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ActiveSessionQuery, StartSessionMutation } from '@/api/training';
import type { StartSessionInput } from '@/generated/graphql';
import { errorCode, errorMessage } from '@/lib/errors';

/**
 * Starts a workout (empty / from a plan / from a schedule entry) and opens /workout. Only one
 * workout may be active (CONFLICT from training-service): then the user is offered to continue it.
 */
export function useStartWorkout() {
  const navigate = useNavigate();
  const client = useApolloClient();
  const [mutate, { loading }] = useMutation(StartSessionMutation, {
    update(cache, { data }) {
      if (data) {
        cache.writeQuery({
          query: ActiveSessionQuery,
          data: { __typename: 'Query', activeSession: data.startSession },
        });
      }
    },
    refetchQueries: ['MySchedule', 'Dashboard'],
  });

  async function start(input: StartSessionInput = {}) {
    try {
      await mutate({ variables: { input } });
      navigate('/workout');
    } catch (e) {
      if (errorCode(e) === 'CONFLICT') {
        void client.query({ query: ActiveSessionQuery, fetchPolicy: 'network-only' }).catch(() => undefined);
        toast.warning('У вас уже есть активная тренировка', {
          description: 'Завершите или отмените её, прежде чем начинать новую.',
          action: { label: 'Продолжить', onClick: () => navigate('/workout') },
        });
        return;
      }
      toast.error(errorMessage(e));
    }
  }

  return { start, starting: loading };
}
