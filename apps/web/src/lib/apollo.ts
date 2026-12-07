import {
  ApolloClient,
  ApolloLink,
  CombinedGraphQLErrors,
  HttpLink,
  InMemoryCache,
  ServerError,
} from '@apollo/client';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { Observable } from 'rxjs';
import { tokenStore } from './token-store';

/**
 * Sends operations marked with `context: { serial: true }` one after another. Every edit of the
 * active workout rewrites the whole session aggregate with optimistic locking on the server
 * (training-service: version check → CONFLICT), so two in-flight edits would race. Mutations are
 * still called immediately: their optimistic responses update the UI at once, only the network
 * requests queue up here.
 */
class SerialLink extends ApolloLink {
  private tail: Promise<void> = Promise.resolve();

  constructor() {
    super((operation, forward) => {
      if (!operation.getContext().serial) return forward(operation);
      return new Observable((observer) => {
        let release: () => void = () => {};
        const previous = this.tail;
        this.tail = new Promise<void>((resolve) => {
          release = resolve;
        });
        let cancelled = false;
        let subscription: { unsubscribe(): void } | undefined;
        void previous.then(() => {
          if (cancelled) return;
          subscription = forward(operation).subscribe({
            next: (value) => observer.next(value),
            error: (error: unknown) => {
              release();
              observer.error(error);
            },
            complete: () => {
              release();
              observer.complete();
            },
          });
        });
        return () => {
          cancelled = true;
          subscription?.unsubscribe();
          release();
        };
      });
    });
  }
}

/** An invalid or expired token: the gateway answers HTTP 401 / UNAUTHENTICATED → log out. */
function isRejectedToken(error: unknown): boolean {
  if (ServerError.is(error)) return error.statusCode === 401;
  if (CombinedGraphQLErrors.is(error)) {
    return error.errors.some((e) => e.extensions?.code === 'UNAUTHENTICATED');
  }
  return false;
}

export function createApolloClient(): ApolloClient {
  const authLink = new SetContextLink((prevContext) => {
    const token = tokenStore.get();
    return {
      headers: { ...prevContext.headers, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    };
  });

  const errorLink = new ErrorLink(({ error, operation }) => {
    const sentToken = Boolean(operation.getContext().headers?.authorization);
    if (sentToken && isRejectedToken(error)) tokenStore.clear();
  });

  const httpLink = new HttpLink({ uri: '/graphql' });

  return new ApolloClient({
    link: ApolloLink.from([errorLink, new SerialLink(), authLink, httpLink]),
    cache: new InMemoryCache({
      typePolicies: {
        Query: {
          fields: {
            // History is paged with limit/offset ("show more"); pages are stitched into one list.
            mySessions: {
              keyArgs: false,
              merge(existing: { items: unknown[]; total: number } | undefined, incoming, { args }) {
                const offset = typeof args?.offset === 'number' ? args.offset : 0;
                const items = existing && offset > 0 ? existing.items.slice(0, offset) : [];
                return { ...incoming, items: [...items, ...incoming.items] };
              },
            },
          },
        },
        WorkoutSession: {
          fields: {
            exercises: { merge: false },
            newRecords: { merge: false },
          },
        },
        WorkoutPlan: { fields: { exercises: { merge: false } } },
      },
    }),
  });
}
