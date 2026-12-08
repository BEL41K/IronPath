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
import { RECORD_LABEL } from '@/lib/labels';

/** /progress — statistics (View). */
export default function ProgressPage() {
  const p = useProgress();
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
            <div className="-mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[20rem] text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-2 font-medium">Упражнение</th>
                    <th className="py-2 pr-2 font-medium">Тип</th>
                    <th className="py-2 pr-2 text-right font-medium">Значение</th>
                    <th className="hidden py-2 text-right font-medium sm:table-cell">Дата</th>
                  </tr>
                </thead>
                <tbody>
                  {[...p.records]
                    .sort(
                      (a, b) =>
                        a.exercise.name.localeCompare(b.exercise.name, 'ru') || a.type.localeCompare(b.type),
                    )
                    .map((r) => (
                      <tr key={`${r.exercise.id}:${r.type}`} className="border-b last:border-0">
                        <td className="max-w-[9rem] truncate py-2 pr-2 font-medium sm:max-w-none">
                          {r.exercise.name}
                        </td>
                        <td className="py-2 pr-2 text-muted-foreground">{RECORD_LABEL[r.type]}</td>
                        <td className="py-2 pr-2 text-right font-display font-extrabold whitespace-nowrap">
                          {formatRecordValue(r.type, r.value, r.reps)}
                        </td>
                        <td className="hidden py-2 text-right whitespace-nowrap text-muted-foreground sm:table-cell">
                          {formatDate(r.achievedAt, 'd MMM yyyy')}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
