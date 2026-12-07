import { createContext, useContext } from 'react';
import type { UserFieldsFragment } from '@/generated/graphql';

export interface AuthState {
  /** true when a token is stored (the user may still be loading). */
  isAuthenticated: boolean;
  user: UserFieldsFragment | null;
  loadingUser: boolean;
  signIn(accessToken: string, user: UserFieldsFragment): void;
  signOut(): Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
