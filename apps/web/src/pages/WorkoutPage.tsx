import { CalendarCheck, ClipboardList, Flag, Loader2, Play, Plus, Timer, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ColorDot, EmptyState, ErrorState, ListSkeleton } from '@/components/common';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ExerciseBlock } from '@/components/workout/ExerciseBlock';
import { RestTimerOverlay } from '@/components/workout/RestTimerOverlay';
import { WorkoutSummaryDialog } from '@/components/workout/WorkoutSummaryDialog';
import { useActiveWorkout } from '@/hooks/useActiveWorkout';
import { useExerciseCatalog } from '@/hooks/useExerciseCatalog';
import { useSessionRecords } from '@/hooks/useSessionRecords';
import { useWorkoutLauncher } from '@/hooks/useWorkoutLauncher';
import { countSets } from '@/hooks/workout-model';
import { errorMessage } from '@/lib/errors';
import { formatClock, formatVolume, plural } from '@/lib/format';
import { cn } from '@/lib/utils';

/** /workout — the main screen (View): active workout or a launcher when nothing is in progress. */
export function WorkoutPage() {
  const workout = useActiveWorkout();
  const navigate = useNavigate();
  const records = useSessionRecords(workout.finished?.id ?? null);
  const launcher = useWorkoutLauncher(Boolean(workout.session) || workout.loading);
  const [pickerOpen, setPickerOpen] = useState(false);
  const catalog = useExerciseCatalog(!pickerOpen);
  const [confirm, setConfirm] = useState<'complete' | 'discard' | null>(null);
  const [notes, setNotes] = useState('');

  const session = workout.session;
  const finished = workout.finished;

  const summary = (
    <WorkoutSummaryDialog
      summary={finished}
      recordsPending={records.pending}
      records={records.records}
      onOpenDetails={() => {
        if (finished) navigate(`/history/${finished.id}`);
        workout.closeSummary();
      }}
      onDone={() => {
        workout.closeSummary();
        navigate('/');
      }}
    />
  );

  if (workout.loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-3xl" />
        <ListSkeleton rows={2} className="[&>*]:h-64" />
      </div>
    );
  }

  if (workout.error && !session) {
    return <ErrorState message={errorMessage(workout.error)} onRetry={workout.refetch} />;
  }

  if (!session) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold md:text-4xl">Тренировка</h1>
          <p className="mt-1.5 text-base text-muted-foreground">
            Начните новую тренировку с нуля или по одному из планов
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <section
            className={cn(
              'flex flex-col gap-5 rounded-3xl bg-primary p-6 text-primary-foreground md:flex-row md:items-center md:p-8',
              launcher.todays.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12',
            )}
          >
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Zap className="size-8" strokeWidth={2.25} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-3xl font-black">Новая тренировка</h2>
              <p className="mt-1 text-lg opacity-90">
                Добавляйте упражнения по ходу — каждый подход сохраняется на сервере сразу.
              </p>
            </div>
            <Button
              size="lg"
              className="shrink-0 bg-white text-primary shadow-none hover:bg-white/90 max-md:w-full"
              onClick={launcher.startEmpty}
              disabled={launcher.starting}
            >
              {launcher.starting ? <Loader2 className="animate-spin" /> : <Play className="fill-current" />}
              Начать новую тренировку
            </Button>
          </section>

          {launcher.todays.length > 0 && (
            <Card className="gap-3 lg:col-span-5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarCheck className="size-6 text-primary" />
                  На сегодня
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {launcher.todays.map((entry) => (
                  <div key={entry.id} className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3">
                    <ColorDot color={entry.plan.color} className="size-3.5" />
                    <span className="min-w-0 flex-1 truncate text-lg font-bold">{entry.plan.name}</span>
                    <Button
                      size="sm"
                      onClick={() => launcher.startScheduled(entry.id)}
                      disabled={launcher.starting}
                    >
                      <Play className="fill-current" />
                      Начать
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-extrabold">
              <ClipboardList className="size-6 text-primary" />
              По плану
            </h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/plans">Все планы</Link>
            </Button>
          </div>
          {launcher.loading ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-72 rounded-3xl" />
              ))}
            </div>
          ) : launcher.plans.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Планов пока нет"
              description="Создайте шаблон тренировки, чтобы стартовать в одно касание."
              action={
                <Button asChild variant="outline">
                  <Link to="/plans/new">
                    <Plus />
                    Создать план
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {launcher.plans.map((plan) => {
                const totalSets = plan.exercises.reduce((sum, e) => sum + e.targetSets, 0);
                return (
                  <Card key={plan.id} className="relative gap-4 overflow-hidden px-6 pt-7 pb-6">
                    <span
                      className="absolute inset-x-0 top-0 h-2 bg-primary"
                      style={plan.color ? { backgroundColor: plan.color } : undefined}
                    />
                    <div>
                      <h3 className="truncate text-2xl font-extrabold">{plan.name}</h3>
                      <p className="mt-0.5 text-base text-muted-foreground">
                        {plan.exercises.length}{' '}
                        {plural(plan.exercises.length, ['упражнение', 'упражнения', 'упражнений'])} ·{' '}
                        {totalSets} {plural(totalSets, ['подход', 'подхода', 'подходов'])}
                      </p>
                    </div>
                    <ol className="space-y-1.5">
                      {[...plan.exercises]
                        .sort((a, b) => a.order - b.order)
                        .map((e, i) => (
                          <li key={`${e.exercise.id}:${i}`} className="flex min-w-0 items-baseline gap-2">
                            <span className="w-5 shrink-0 font-display font-extrabold text-muted-foreground">
                              {i + 1}
                            </span>
                            <span className="truncate">{e.exercise.name}</span>
                            <span className="ml-auto shrink-0 text-sm font-semibold text-muted-foreground">
                              {e.targetSets}×{e.targetReps}
                            </span>
                          </li>
                        ))}
                    </ol>
                    <Button
                      size="lg"
                      className="mt-auto w-full"
                      onClick={() => launcher.startPlan(plan.id)}
                      disabled={launcher.starting}
                    >
                      <Play className="fill-current" />
                      Старт
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
        {summary}
      </div>
    );
  }

  const sets = countSets(session);

  return (
    <div className="space-y-4">
      {/* Sticky header: name, live duration, volume, finish */}
      <div className="sticky top-16 z-20 -mx-4 bg-background/90 px-4 py-3 backdrop-blur md:top-0 md:-mx-10 md:px-10">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-extrabold md:text-3xl">{session.name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-base text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-display font-extrabold text-primary tabular-nums">
                <Timer className="size-4" />
                {formatClock(workout.elapsedSec)}
              </span>
              <span>{formatVolume(session.totalVolumeKg)}</span>
              <span>
                {sets.done}/{sets.total} подх.
              </span>
            </p>
          </div>
          <Button onClick={() => setConfirm('complete')} disabled={workout.completing}>
            <Flag />
            Завершить
          </Button>
        </div>
      </div>

      {session.exercises.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="Добавьте первое упражнение"
          description="Подходы сохраняются на сервере сразу — можно спокойно обновлять страницу."
        />
      ) : (
        <div className="space-y-3">
          {session.exercises.map((item) => {
            const previous = workout.lastPerformance[item.exercise.id];
            return (
              <ExerciseBlock
                key={item.exercise.id}
                item={item}
                previous={previous ? { performedAt: previous.performedAt, sets: previous.sets } : null}
                onToggleSet={(set, values) => workout.toggleSet(item, set, values)}
                onCommitSet={(set, values) => workout.updateSetValues(set, values)}
                onDeleteSet={(set) => workout.deleteSet(set)}
                onAddSet={() => workout.addSet(item.exercise.id)}
                onRemove={() => workout.removeExercise(item.exercise.id)}
              />
            );
          })}
        </div>
      )}

      <Button
        variant="outline"
        size="lg"
        className="w-full border-dashed"
        onClick={() => setPickerOpen(true)}
      >
        <Plus />
        Добавить упражнение
      </Button>
      <Button
        variant="ghost"
        className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setConfirm('discard')}
      >
        <Trash2 />
        Отменить тренировку
      </Button>

      <ExercisePicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        exercises={catalog.exercises}
        loading={catalog.loading}
        selectedIds={session.exercises.map((e) => e.exercise.id)}
        onPick={(exercise) => {
          workout.addExercise(exercise);
          setPickerOpen(false);
        }}
      />

      <ConfirmDialog
        open={confirm === 'complete'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Завершить тренировку?"
        description={
          sets.done === 0
            ? 'Нет ни одного отмеченного подхода — тренировка сохранится пустой.'
            : sets.done < sets.total
              ? `Отмечено ${sets.done} из ${sets.total} подходов. Неотмеченные не попадут в статистику.`
              : `Все ${sets.total} ${plural(sets.total, ['подход', 'подхода', 'подходов'])} выполнены. Отличная работа!`
        }
        confirmLabel="Завершить"
        busy={workout.completing}
        onConfirm={async () => {
          if (await workout.complete(notes)) {
            setConfirm(null);
            setNotes('');
          }
        }}
      >
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Заметка к тренировке (необязательно)"
          maxLength={1000}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={confirm === 'discard'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Отменить тренировку?"
        description="Все подходы этой тренировки будут удалены без возможности восстановления."
        confirmLabel="Отменить тренировку"
        destructive
        busy={workout.discarding}
        onConfirm={async () => {
          if (await workout.discard()) {
            setConfirm(null);
            navigate('/');
          }
        }}
      />

      <RestTimerOverlay timer={workout.rest} />
      {summary}
    </div>
  );
}
