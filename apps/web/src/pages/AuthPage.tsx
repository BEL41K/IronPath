import { Dumbbell, Loader2, LogIn } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type AuthMode, useAuthForm } from '@/hooks/useAuthForm';

/** /login and /register (View). */
export function AuthPage({ mode }: { mode: AuthMode }) {
  const form = useAuthForm(mode);
  const isLogin = mode === 'login';

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_60%)] px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo className="text-2xl" />
          <p className="text-sm text-muted-foreground">Планируй. Тренируйся. Прогрессируй.</p>
        </div>

        <Card>
          <CardHeader className="flex-col">
            <CardTitle className="text-xl">{isLogin ? 'Вход' : 'Регистрация'}</CardTitle>
            <CardDescription>
              {isLogin ? 'Войдите, чтобы продолжить тренировки' : 'Создайте аккаунт за минуту'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={form.submit} noValidate>
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="displayName">Имя</Label>
                  <Input
                    id="displayName"
                    autoComplete="nickname"
                    value={form.fields.displayName}
                    onChange={(e) => form.setDisplayName(e.target.value)}
                    placeholder="Как к вам обращаться"
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={form.fields.email}
                  onChange={(e) => form.setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  value={form.fields.password}
                  onChange={(e) => form.setPassword(e.target.value)}
                  placeholder={isLogin ? '••••••••' : 'Не короче 8 символов'}
                />
              </div>

              {form.error && (
                <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {form.error}
                </p>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={form.submitting}>
                {form.submitting ? <Loader2 className="animate-spin" /> : <LogIn />}
                {isLogin ? 'Войти' : 'Создать аккаунт'}
              </Button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              или
              <span className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              disabled={form.submitting}
              onClick={() => void form.signInAsDemo()}
            >
              <Dumbbell />
              Войти как демо
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          {isLogin ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
          <Link to={isLogin ? '/register' : '/login'} className="font-medium text-primary hover:underline">
            {isLogin ? 'Зарегистрироваться' : 'Войти'}
          </Link>
        </p>
      </div>
    </main>
  );
}
