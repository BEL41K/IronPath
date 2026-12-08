import { BarChart3, Dumbbell, Flame, LineChart, Medal, Trophy, Weight } from 'lucide-react';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { MuscleDistributionChart, WeeklyVolumeChart } from '@/components/charts/StatsCharts';
import { EmptyState, ErrorState, PageHeader, StatCard, StatCardSkeleton } from '@/components/common';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useProgress } from '@/hooks/useProgress';
import { errorMessage } from '@/lib/errors';
import { formatDate, formatRecordValue, formatVolume } from '@/lib/format';
import type { RecordType } from '@/generated/graphql';
import { RECORD_LABEL } from '@/lib/labels';

const RECORD_ORDER: readonly RecordType[] = ['EST_1RM', 'MAX_WEIGHT', 'MAX_REPS', 'SESSION_VOLUME'];

type ProgressRecord = ReturnType<typeof useProgress>['records'][number];

/** One entry per exercise with its records in a fixed order, alphabetical by exercise name. */
function groupRecords(records: readonly ProgressRecord[]) {
  const byExercise = new Map<
    string,
    { id: string; name: string; latest: string; records: ProgressRecord[] }
  >();
  for (const r of records) {
    const group = byExercise.get(r.exercise.id) ?? {
      id: r.exercise.id,
      name: r.exercise.name,
      latest: r.achievedAt,
      records: [],
    };
    group.records.push(r);
    if (r.achievedAt > group.latest) group.latest = r.achievedAt;
    byExercise.set(r.exercise.id, group);
  }
  return [...byExercise.values()]
    .map((g) => ({
      ...g,
      records: g.records.sort((a, b) => RECORD_ORDER.indexOf(a.type) - RECORD_ORDER.indexOf(b.type)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

/** /progress — statistics (View). */
export default function ProgressPage() {
  const p = useProgress();
  const recordGroups = groupRecords(p.records);
  const hasWeekly = p.weekly.some((w) => w.workouts > 0);

  if (p.error && !p.overview) return <ErrorState message={errorMessage(p.error)} onRetry={p.refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader title="Прогресс" description="Объём, рекорды и динамика по упражнениям" />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {p.loading || !p.overview ? (
          Array.from({ length: 4 }, (_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Всего тренировок" value={p.overview.totalWorkouts} icon={Dumbbell} tone="blue" />
            <StatCard
              label="Общий объём"
              value={formatVolume(p.overview.totalVolumeKg)}
              icon={Weight}
              tone="violet"
            />
            <StatCard label="Серия недель" value={p.overview.currentStreakWeeks} icon={Flame} tone="orange" />
            <StatCard
              label="Лучшая серия"
              value={`${p.overview.longestStreakWeeks} нед.`}
              icon={Medal}
              tone="green"
            />
          </>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-col items-start gap-1">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="size-5 text-primary" />
              Объём по неделям
            </CardTitle>
            <CardDescription>Последние 12 недель</CardDescription>
          </CardHeader>
          <CardContent>
            {p.loading ? (
              <Skeleton className="h-60 w-full" />
            ) : hasWeekly ? (
              <WeeklyVolumeChart weeks={p.weekly} />
            ) : (
              <EmptyState
                icon={BarChart3}
                title="Нет данных"
                description="Завершите хотя бы одну тренировку."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-col items-start gap-1">
            <CardTitle>Группы мышц</CardTitle>
            <CardDescription>Объём за 30 дней</CardDescription>
          </CardHeader>
          <CardContent>
            {p.loading ? (
              <Skeleton className="h-60 w-full" />
            ) : p.muscles.length > 0 ? (
              <MuscleDistributionChart muscles={p.muscles} />
            ) : (
              <EmptyState
                icon={Dumbbell}
                title="Нет данных"
                description="За последний месяц тренировок не было."
              />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <LineChart className="size-5 text-primary" />
              Динамика упражнения
            </CardTitle>
            <CardDescription className="mt-1">
              Расчётный 1ПМ (формула Эпли) и максимальный вес
            </CardDescription>
          </div>
          {p.exerciseOptions.length > 0 && (
            <NativeSelect
              value={p.exerciseId ?? ''}
              onChange={(e) => p.selectExercise(e.target.value)}
              className="sm:w-64"
              aria-label="Упражнение"
            >
              {p.exerciseOptions.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </CardHeader>
        <CardContent>
          {p.loading || p.exerciseProgressLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : p.exerciseProgress.length > 0 ? (
            <ProgressLineChart points={p.exerciseProgress} />
          ) : (
            <EmptyState
              icon={LineChart}
              title="График появится после тренировок"
              description="Выполните упражнение хотя бы раз — здесь будет видна динамика."
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="size-5 text-warning" />
            Личные рекорды
          </CardTitle>
        </CardHeader>
        <CardContent>
          {p.loading ? (
            <Skeleton className="h-40 w-full" />
          ) : p.records.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Рекордов пока нет"
              description="Они считаются автоматически после каждой тренировки."
            />
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {recordGroups.map((g) => (
                <li key={g.id} className="rounded-2xl bg-muted px-4 py-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 truncate text-base font-bold">{g.name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">
                      {formatDate(g.latest, 'd MMM')}
                    </span>
                  </div>
                  <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5">
                    {g.records.map((r) => (
                      <div key={r.type}>
                        <dt className="text-xs text-muted-foreground">{RECORD_LABEL[r.type]}</dt>
                        <dd className="font-display text-lg font-extrabold whitespace-nowrap">
                          {formatRecordValue(r.type, r.value, r.reps)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
