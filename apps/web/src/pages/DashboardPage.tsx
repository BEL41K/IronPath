import { CalendarDays, Clock, Dumbbell, Flame, Play, Trophy, Weight } from 'lucide-react';
import { Link } from 'react-router';
import { ActivityHeatmap } from '@/components/charts/ActivityHeatmap';
import { ColorDot, EmptyState, ErrorState, StatCard, StatCardSkeleton } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/auth-context';
import { useDashboard } from '@/hooks/useDashboard';
import { errorMessage } from '@/lib/errors';
import {
  formatDate,
  formatDuration,
  formatRecordValue,
  formatRelative,
  formatVolume,
  plural,
} from '@/lib/format';
import { RECORD_LABEL } from '@/lib/labels';

function greeting(date: Date): string {
  const h = date.getHours();
  if (h < 6) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

/** / — dashboard (View). */
export function DashboardPage() {
  const { user } = useAuth();
  const d = useDashboard();
  const week = d.overview?.thisWeek;
  const streak = d.overview?.currentStreakWeeks ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base text-muted-foreground">{greeting(d.today)},</p>
          {user ? (
            <h1 className="truncate text-3xl font-extrabold md:text-4xl">{user.displayName}</h1>
          ) : (
            <Skeleton className="mt-1 h-8 w-40" />
          )}
        </div>
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link to="/workout">
            <Play className="fill-current" />
            {d.activeSession ? 'Продолжить тренировку' : 'Начать тренировку'}
          </Link>
        </Button>
      </div>

      {d.error && !d.overview ? (
        <ErrorState message={errorMessage(d.error)} onRetry={d.refetch} />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-xl font-extrabold">Эта неделя</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {d.loading || !week ? (
                Array.from({ length: 4 }, (_, i) => <StatCardSkeleton key={i} />)
              ) : (
                <>
                  <StatCard
                    label="Тренировки"
                    value={week.workouts}
                    hint={`${week.totalSets} ${plural(week.totalSets, ['подход', 'подхода', 'подходов'])}`}
                    icon={Dumbbell}
                    tone="blue"
                  />
                  <StatCard
                    label="Объём"
                    value={formatVolume(week.totalVolumeKg)}
                    icon={Weight}
                    tone="violet"
                  />
                  <StatCard
                    label="Время"
                    value={formatDuration(week.durationMin * 60)}
                    icon={Clock}
                    tone="green"
                  />
                  <StatCard
                    label="Серия недель"
                    value={streak}
                    hint={`Рекорд: ${d.overview?.longestStreakWeeks ?? 0} ${plural(d.overview?.longestStreakWeeks ?? 0, ['неделя', 'недели', 'недель'])}`}
                    icon={Flame}
                    tone="orange"
                  />
                </>
              )}
            </div>
          </section>

          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarDays className="size-5 text-primary" />
                  Ближайшая тренировка
                </CardTitle>
              </CardHeader>
              <CardContent>
                {d.loading ? (
                  <Skeleton className="h-16 w-full" />
                ) : d.nextWorkout ? (
                  <div className="flex items-center gap-3">
                    <ColorDot color={d.nextWorkout.plan.color} className="size-4" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{d.nextWorkout.plan.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {d.isNextToday ? 'Сегодня' : formatDate(d.nextWorkout.date, 'EEEE, d MMMM')} ·{' '}
                        {d.nextWorkout.plan.exercises.length}{' '}
                        {plural(d.nextWorkout.plan.exercises.length, [
                          'упражнение',
                          'упражнения',
                          'упражнений',
                        ])}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => d.nextWorkout && d.startScheduled(d.nextWorkout.id)}
                      disabled={d.starting || Boolean(d.activeSession)}
                    >
                      <Play className="fill-current" />
                      Начать
                    </Button>
                  </div>
                ) : (
                  <EmptyState
                    icon={CalendarDays}
                    title="Ничего не запланировано"
                    description="Назначьте план на удобный день в календаре."
                    action={
                      <Button asChild variant="outline" size="sm">
                        <Link to="/calendar">Открыть календарь</Link>
                      </Button>
                    }
                    className="py-6"
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="size-5 text-warning" />
                  Последние рекорды
                </CardTitle>
                <Link to="/progress" className="text-sm text-primary hover:underline">
                  Все
                </Link>
              </CardHeader>
              <CardContent>
                {d.loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : d.recentRecords.length === 0 ? (
                  <EmptyState
                    icon={Trophy}
                    title="Рекордов пока нет"
                    description="Завершите тренировку — личные рекорды посчитаются автоматически."
                    className="py-6"
                  />
                ) : (
                  <ul className="divide-y">
                    {d.recentRecords.map((r) => (
                      <li
                        key={`${r.exercise.id}:${r.type}`}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{r.exercise.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {RECORD_LABEL[r.type]} · {formatRelative(r.achievedAt)}
                          </span>
                        </span>
                        <span className="shrink-0 font-display text-lg font-extrabold text-warning">
                          {formatRecordValue(r.type, r.value, r.reps)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Активность за полгода</CardTitle>
              <span className="text-sm text-muted-foreground">
                {d.overview
                  ? `Всего ${d.overview.totalWorkouts} ${plural(d.overview.totalWorkouts, ['тренировка', 'тренировки', 'тренировок'])} · ${formatVolume(d.overview.totalVolumeKg)}`
                  : ''}
              </span>
            </CardHeader>
            <CardContent>
              {d.loading ? (
                <Skeleton className="h-32 w-full" />
              ) : (
                <>
                  <ActivityHeatmap days={d.activity} today={d.today} />
                  {d.activity.every((a) => a.workouts === 0) && (
                    <p className="mt-3 text-center text-sm text-muted-foreground">
                      Здесь появятся ваши тренировки — каждая клетка это день.
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
