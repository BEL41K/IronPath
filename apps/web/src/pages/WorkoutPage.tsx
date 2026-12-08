import { CalendarCheck, ClipboardList, Flag, Loader2, Play, Plus, Timer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ColorDot, EmptyState, ErrorState, ListSkeleton } from '@/components/common';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
          <p className="mt-1 text-sm text-muted-foreground">Начните пустую тренировку или выберите план</p>
        </div>

        <Button
          size="lg"
          className="h-16 w-full text-lg"
          onClick={launcher.startEmpty}
          disabled={launcher.starting}
        >
          {launcher.starting ? <Loader2 className="animate-spin" /> : <Play className="fill-current" />}
          Начать пустую тренировку
        </Button>

        {launcher.todays.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <CalendarCheck className="size-5 text-primary" />
              Запланировано на сегодня
            </h2>
            {launcher.todays.map((entry) => (
              <Card key={entry.id} className="flex-row items-center gap-3 px-4 py-3">
                <ColorDot color={entry.plan.color} />
                <span className="min-w-0 flex-1 truncate font-medium">{entry.plan.name}</span>
                <Button
                  size="sm"
                  onClick={() => launcher.startScheduled(entry.id)}
                  disabled={launcher.starting}
                >
                  <Play className="fill-current" />
                  Начать
                </Button>
              </Card>
            ))}
          </section>
        )}

        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <ClipboardList className="size-5 text-primary" />
            По плану
          </h2>
          {launcher.loading ? (
            <ListSkeleton rows={2} />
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
            <div className="grid gap-3 sm:grid-cols-2">
              {launcher.plans.map((plan) => (
                <Card key={plan.id} className="min-w-0 flex-row items-center gap-3 px-4 py-3">
                  <ColorDot color={plan.color} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{plan.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {plan.exercises.length}{' '}
                      {plural(plan.exercises.length, ['упражнение', 'упражнения', 'упражнений'])}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => launcher.startPlan(plan.id)}
                    disabled={launcher.starting}
                  >
                    <Play />
                    Старт
                  </Button>
                </Card>
              ))}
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
