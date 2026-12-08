import { Plus, Timer, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { isPendingSet, type SessionExercise, type SetValues, type WorkoutSet } from '@/hooks/workout-model';
import { formatClock, formatDateTimeHuman } from '@/lib/format';
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import { SetRow } from './SetRow';

export interface ExerciseBlockProps {
  item: SessionExercise;
  previous: { performedAt: string; sets: readonly SetValues[] } | null;
  onToggleSet(set: WorkoutSet, values: SetValues): void;
  onCommitSet(set: WorkoutSet, values: SetValues): void;
  onDeleteSet(set: WorkoutSet): void;
  onAddSet(): void;
  onRemove(): void;
}

/** An exercise of the active workout with its sets table (presentational). */
export function ExerciseBlock({ item, previous, ...on }: ExerciseBlockProps) {
  const done = item.sets.filter((s) => s.completed).length;

  return (
    <Card className="gap-3 py-5">
      <div className="flex items-start gap-3 px-5">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl leading-tight font-extrabold">{item.exercise.name}</h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>
              {MUSCLE_LABEL[item.exercise.muscleGroup]} · {EQUIPMENT_LABEL[item.exercise.equipment]}
            </span>
            <span className="inline-flex items-center gap-1">
              <Timer className="size-4" />
              отдых {formatClock(item.restSeconds)}
            </span>
            <span>
              {done}/{item.sets.length} подх.
            </span>
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={on.onRemove}
          aria-label={`Убрать упражнение «${item.exercise.name}»`}
          className="-mt-1 -mr-1 text-muted-foreground"
        >
          <X className="size-5" />
        </Button>
      </div>

      <div className="px-4">
        <div className="grid grid-cols-[1.5rem_minmax(0,1fr)_4.5rem_3.75rem_3rem] gap-1.5 px-1 pb-1 text-xs font-bold whitespace-nowrap text-muted-foreground md:grid-cols-[2.25rem_minmax(0,1fr)_6rem_5rem_3rem_2.5rem] md:gap-2">
          <span className="text-center">№</span>
          <span title={previous ? formatDateTimeHuman(previous.performedAt) : undefined}>Прошлый раз</span>
          <span className="text-center">кг</span>
          <span className="text-center">Повт.</span>
          <span className="text-center">✓</span>
        </div>
        <div className="space-y-1.5">
          {item.sets.map((set, index) => (
            <SetRow
              key={set.id}
              index={index}
              reps={set.reps}
              weightKg={set.weightKg}
              completed={set.completed}
              pending={isPendingSet(set)}
              previous={previous?.sets[index] ?? null}
              onToggle={(values) => on.onToggleSet(set, values)}
              onCommit={(values) => on.onCommitSet(set, values)}
              onDelete={() => on.onDeleteSet(set)}
            />
          ))}
        </div>
        {item.sets.length === 0 && (
          <p className="py-3 text-center text-sm text-muted-foreground">Подходов пока нет</p>
        )}
        <Button variant="secondary" className="mt-3 w-full" onClick={on.onAddSet}>
          <Plus />
          Добавить подход
        </Button>
      </div>
    </Card>
  );
}
