import { Loader2, LogOut, Save } from 'lucide-react';
import { PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import type { FitnessGoal } from '@/generated/graphql';
import { useProfileForm } from '@/hooks/useProfileForm';
import { formatDate } from '@/lib/format';
import { GOAL_LABEL, GOALS } from '@/lib/labels';

/** /profile (View). */
export function ProfilePage() {
  const f = useProfileForm();
  const { user, draft } = f;

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Профиль" />
      {!user || !draft ? (
        <Skeleton className="h-96 w-full rounded-3xl" />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-nowrap items-center justify-start gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/15 text-2xl font-bold text-primary">
                {user.displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <CardTitle className="truncate text-lg">{user.displayName}</CardTitle>
                <CardDescription className="truncate">{user.email}</CardDescription>
                <CardDescription className="text-xs">
                  С нами с {formatDate(user.createdAt, 'd MMMM yyyy')}
                </CardDescription>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardContent>
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void f.save();
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="displayName">Имя</Label>
                  <Input
                    id="displayName"
                    value={draft.displayName}
                    maxLength={60}
                    onChange={(e) => f.change({ displayName: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="height">Рост, см</Label>
                    <Input
                      id="height"
                      inputMode="numeric"
                      value={draft.heightCm}
                      placeholder="—"
                      onChange={(e) => f.change({ heightCm: e.target.value.replace(/\D/g, '') })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weight">Вес, кг</Label>
                    <Input
                      id="weight"
                      inputMode="decimal"
                      value={draft.weightKg}
                      placeholder="—"
                      onChange={(e) => f.change({ weightKg: e.target.value.replace(/[^\d.,]/g, '') })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="goal">Цель</Label>
                  <NativeSelect
                    id="goal"
                    value={draft.goal}
                    onChange={(e) => f.change({ goal: e.target.value as FitnessGoal | '' })}
                  >
                    <option value="">Не выбрана</option>
                    {GOALS.map((g) => (
                      <option key={g} value={g}>
                        {GOAL_LABEL[g]}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                {f.error && (
                  <p
                    role="alert"
                    className="rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {f.error}
                  </p>
                )}
                <Button type="submit" className="w-full" disabled={!f.dirty || f.saving}>
                  {f.saving ? <Loader2 className="animate-spin" /> : <Save />}
                  Сохранить
                </Button>
              </form>
            </CardContent>
          </Card>

          <Button
            variant="outline"
            size="lg"
            className="w-full text-destructive hover:text-destructive"
            onClick={() => void f.signOut()}
          >
            <LogOut />
            Выйти из аккаунта
          </Button>
        </div>
      )}
    </div>
  );
}
