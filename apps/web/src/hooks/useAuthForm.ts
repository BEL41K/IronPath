import { useMutation } from '@apollo/client/react';
import { type FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { LoginMutation, RegisterMutation } from '@/api/auth';
import { errorMessage } from '@/lib/errors';
import { useAuth } from './auth-context';

/** Credentials of the demo account created by `make seed` (scripts/seed-demo.ts). */
export const DEMO_CREDENTIALS = { email: 'demo@ironpath.ru', password: 'Demo12345!' } as const;

export type AuthMode = 'login' | 'register';

/** Controller of /login and /register: field state, client validation, mutations, redirect. */
export function useAuthForm(mode: AuthMode) {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [login, loginState] = useMutation(LoginMutation);
  const [register, registerState] = useMutation(RegisterMutation);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  async function signInWith(credentials: { email: string; password: string }) {
    setError(null);
    try {
      const { data } = await login({ variables: { input: credentials } });
      if (!data) return;
      signIn(data.login.accessToken, data.login.user);
      navigate(from, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function validate(): string | null {
    if (mode === 'register' && displayName.trim().length === 0) return 'Введите имя';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Введите корректный email';
    if (mode === 'register' && password.length < 8) return 'Пароль должен быть не короче 8 символов';
    if (password.length === 0) return 'Введите пароль';
    return null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = validate();
    if (invalid) {
      setError(invalid);
      return;
    }
    if (mode === 'login') {
      await signInWith({ email: email.trim(), password });
      return;
    }
    setError(null);
    try {
      const { data } = await register({
        variables: { input: { email: email.trim(), password, displayName: displayName.trim() } },
      });
      if (!data) return;
      signIn(data.register.accessToken, data.register.user);
      navigate('/', { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return {
    fields: { displayName, email, password },
    setDisplayName,
    setEmail,
    setPassword,
    error,
    submitting: loginState.loading || registerState.loading,
    submit,
    signInAsDemo: () => signInWith(DEMO_CREDENTIALS),
  };
}
