import { useApolloClient, useQuery } from '@apollo/client/react';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { MeQuery } from '@/api/auth';
import type { UserFieldsFragment } from '@/generated/graphql';
import { AuthContext, type AuthState } from '@/hooks/auth-context';
import { tokenStore } from '@/lib/token-store';

/** Session controller: token in storage → `me` in the Apollo cache; logout wipes the cache. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useApolloClient();
  const token = useSyncExternalStore(tokenStore.subscribe, tokenStore.get);
  const { data, loading } = useQuery(MeQuery, { skip: !token, fetchPolicy: 'cache-first' });

  // Token removed (logout, 401 from the gateway, another tab): drop every cached private query.
  const previousToken = useRef(token);
  useEffect(() => {
    if (previousToken.current && !token) void client.clearStore();
    previousToken.current = token;
  }, [token, client]);

  const signIn = useCallback(
    (accessToken: string, user: UserFieldsFragment) => {
      client.writeQuery({ query: MeQuery, data: { __typename: 'Query', me: user } });
      tokenStore.set(accessToken);
    },
    [client],
  );

  const signOut = useCallback(async () => {
    tokenStore.clear();
    await client.clearStore();
  }, [client]);

  const value = useMemo<AuthState>(
    () => ({
      isAuthenticated: Boolean(token),
      user: token ? (data?.me ?? null) : null,
      loadingUser: Boolean(token) && loading,
      signIn,
      signOut,
    }),
    [token, data, loading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
