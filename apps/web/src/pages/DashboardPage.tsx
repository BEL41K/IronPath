import { ArrowRight, CalendarDays, Clock, Dumbbell, Flame, Play, Plus, Trophy, Weight } from 'lucide-react';
import { Link } from 'react-router';
import { ActivityHeatmap, HeatmapLegend } from '@/components/charts/ActivityHeatmap';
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
import { cn } from '@/lib/utils';

function greeting(date: Date): string {
  const h = date.getHours();
  if (h < 6) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

const exercisesLabel = (n: number) => `${n} ${plural(n, ['упражнение', 'упражнения', 'упражнений'])}`;
const weeksLabel = (n: number) => plural(n, ['неделя', 'недели', 'недель']);

/** / — dashboard (View): bento grid — hero with the next workout, streak, this week, records, activity. */
export function DashboardPage() {
  const { user } = useAuth();
  const d = useDashboard();
  const week = d.overview?.thisWeek;
  const streak = d.overview?.currentStreakWeeks ?? 0;
  const longest = d.overview?.longestStreakWeeks ?? 0;
  const thisWeekDone = d.recentWeeks.at(-1) ?? false;
  const activeDays = d.activity.filter((a) => a.workouts > 0).length;

  if (d.error && !d.overview) return <ErrorState message={errorMessage(d.error)} onRetry={d.refetch} />;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
      {/* Hero: greeting, the next scheduled workout and the main actions */}
      <section className="flex flex-col gap-6 rounded-3xl bg-primary p-6 text-primary-foreground md:p-8 lg:col-span-8">
        <div>
          <p className="text-lg opacity-90">{greeting(d.today)},</p>
          {user ? (
            <h1 className="truncate text-4xl font-black md:text-5xl">{user.displayName}</h1>
          ) : (
            <Skeleton className="mt-2 h-10 w-48 bg-white/25" />
          )}
        </div>

        {d.loading ? (
          <Skeleton className="h-20 w-full rounded-2xl bg-white/20" />
        ) : d.nextWorkout ? (
          <div className="flex items-center gap-4 rounded-2xl bg-white/15 p-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/20">
              <CalendarDays className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold opacity-90 first-letter:uppercase">
                {d.isNextToday ? 'Сегодня' : formatDate(d.nextWorkout.date, 'EEEE, d MMMM')} · по расписанию
              </p>
              <p className="truncate font-display text-2xl font-extrabold">{d.nextWorkout.plan.name}</p>
              <p className="text-sm opacity-90">{exercisesLabel(d.nextWorkout.plan.exercises.length)}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4 rounded-2xl bg-white/15 p-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/20">
              <CalendarDays className="size-6" />
            </span>
            <p className="min-w-0 flex-1">
              <span className="block font-display text-xl font-extrabold">Ничего не запланировано</span>
              <span className="text-sm opacity-90">Назначьте план на удобный день в календаре</span>
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {d.activeSession ? (
            <Button asChild size="lg" className="bg-white text-primary shadow-none hover:bg-white/90">
              <Link to="/workout">
                <Play className="fill-current" />
                Продолжить тренировку
              </Link>
            </Button>
          ) : (
            <>
              {d.nextWorkout && (
                <Button
                  size="lg"
                  className="bg-white text-primary shadow-none hover:bg-white/90"
                  onClick={() => d.nextWorkout && d.startScheduled(d.nextWorkout.id)}
                  disabled={d.starting}
                >
                  <Play className="fill-current" />
                  Начать по плану
                </Button>
              )}
              <Button
                asChild
                size="lg"
                className={cn(
                  'shadow-none',
                  d.nextWorkout
                    ? 'border-2 border-white/60 bg-transparent hover:bg-white/10'
                    : 'bg-white text-primary hover:bg-white/90',
                )}
              >
                <Link to="/workout">
                  <Plus />
                  Новая тренировка
                </Link>
              </Button>
            </>
          )}
          <Button
            asChild
            size="lg"
            className="ml-auto bg-transparent px-3 shadow-none hover:bg-white/10 max-sm:hidden"
          >
            <Link to="/calendar">
              Календарь
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

      {/* Streak: weeks in a row and a strip of the last 8 weeks */}
      <section className="flex flex-col rounded-3xl bg-tint-orange p-6 md:p-8 lg:col-span-4">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Flame className="size-6" strokeWidth={2.25} />
          </span>
          <h2 className="text-xl font-extrabold">Серия недель</h2>
        </div>
        <p className="mt-5 flex items-baseline gap-2">
          <span className="font-display text-8xl leading-none font-black">{streak}</span>
          <span className="text-xl font-bold text-foreground/70">{weeksLabel(streak)} подряд</span>
        </p>
        <p className="mt-4 rounded-2xl bg-card/70 px-4 py-3 text-base font-semibold">
          {thisWeekDone
            ? 'Эта неделя уже в зачёте — так держать!'
            : 'Потренируйтесь на этой неделе, чтобы продлить серию'}
        </p>
        <div className="mt-auto pt-6">
          <div className="flex gap-1.5" aria-label="Последние 8 недель">
            {d.recentWeeks.map((trained, i) => (
              <span
                key={i}
                className={cn('h-3 flex-1 rounded-full', trained ? 'bg-primary' : 'bg-primary/15')}
              />
            ))}
          </div>
          <p className="mt-2 flex justify-between text-sm text-foreground/70">
            <span>8 недель назад</span>
            <span className="font-semibold text-foreground">
              Рекорд: {longest} {weeksLabel(longest)}
            </span>
          </p>
        </div>
      </section>

      <div className="flex min-w-0 flex-col gap-4 lg:col-span-8 lg:gap-5">
        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold">Эта неделя</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {d.loading || !week ? (
              Array.from({ length: 3 }, (_, i) => <StatCardSkeleton key={i} />)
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
                  className="col-span-2 sm:col-span-1"
                />
              </>
            )}
          </div>
        </section>

        <Card className="flex-1">
          <CardHeader>
            <CardTitle>Активность</CardTitle>
            <HeatmapLegend />
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            {d.loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <>
                <div className="hidden sm:block">
                  <ActivityHeatmap days={d.activity} today={d.today} weeks={20} />
                </div>
                <div className="sm:hidden">
                  <ActivityHeatmap days={d.activity} today={d.today} weeks={10} />
                </div>
                {activeDays === 0 && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Здесь появятся ваши тренировки — каждая клетка это день, чем ярче, тем больше объём.
                  </p>
                )}
                <dl className="mt-auto grid gap-2 pt-5 sm:grid-cols-3 sm:gap-3">
                  <MiniStat label="Активных дней за полгода" value={activeDays} />
                  <MiniStat label="Тренировок всего" value={d.overview?.totalWorkouts ?? 0} />
                  <MiniStat label="Поднято всего" value={formatVolume(d.overview?.totalVolumeKg ?? 0)} />
                </dl>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right column: records and upcoming schedule */}
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-4 lg:gap-5">
        <Card className="flex-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="size-6 text-warning" />
              Рекорды
            </CardTitle>
            <Link to="/progress" className="text-base font-semibold text-primary hover:underline">
              Все
            </Link>
          </CardHeader>
          <CardContent>
            {d.loading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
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
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{r.exercise.name}</span>
                      <span className="block text-sm text-muted-foreground">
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

        {d.upcoming.length > 0 && (
          <Card className="gap-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="size-6 text-primary" />
                Дальше по плану
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {d.upcoming.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3">
                    <ColorDot color={e.plan.color} className="size-3.5" />
                    <span className="min-w-0 flex-1 truncate font-semibold">{e.plan.name}</span>
                    <span className="shrink-0 text-sm font-semibold text-muted-foreground">
                      {formatDate(e.date, 'EEEEEE, d MMM')}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-3 sm:block">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-display text-2xl font-extrabold">{value}</dd>
    </div>
  );
}
