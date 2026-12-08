import { Check, Search } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { ExerciseFieldsFragment, MuscleGroup } from '@/generated/graphql';
import { EQUIPMENT_LABEL, MUSCLE_GROUPS, MUSCLE_LABEL } from '@/lib/labels';
import { cn } from '@/lib/utils';

/** Case- and ё-insensitive search: «лежа» finds «лёжа». */
const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е');

export interface ExercisePickerProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  exercises: readonly ExerciseFieldsFragment[];
  loading?: boolean;
  /** Already chosen exercises are marked and not selectable. */
  selectedIds?: readonly string[];
  onPick(exercise: ExerciseFieldsFragment): void;
}

/** Catalog picker with instant client-side search and muscle chips (presentational). */
export function ExercisePicker({
  open,
  onOpenChange,
  exercises,
  loading,
  selectedIds = [],
  onPick,
}: ExercisePickerProps) {
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null);

  const visible = useMemo(() => {
    const q = normalize(search.trim());
    return exercises.filter(
      (e) => (!muscle || e.muscleGroup === muscle) && (!q || normalize(e.name).includes(q)),
    );
  }, [exercises, search, muscle]);

  const groups = MUSCLE_GROUPS.filter((g) => exercises.some((e) => e.muscleGroup === g));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(90dvh,44rem)] flex-col gap-3 p-4 sm:p-5">
        <DialogHeader>
          <DialogTitle>Добавить упражнение</DialogTitle>
          <DialogDescription>Поиск по названию и группе мышц</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Например, жим"
            className="pl-9"
            aria-label="Поиск упражнения"
          />
        </div>
        <div className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-5 sm:px-5">
          <Chip active={muscle === null} onClick={() => setMuscle(null)}>
            Все
          </Chip>
          {groups.map((g) => (
            <Chip key={g} active={muscle === g} onClick={() => setMuscle(muscle === g ? null : g)}>
              {MUSCLE_LABEL[g]}
            </Chip>
          ))}
        </div>
        <div className="-mx-2 min-h-0 flex-1 overflow-y-auto">
          {loading && (
            <div className="space-y-2 px-2">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          )}
          {!loading && visible.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">Ничего не найдено</p>
          )}
          <ul className="space-y-1 px-2">
            {visible.map((exercise) => {
              const selected = selectedIds.includes(exercise.id);
              return (
                <li key={exercise.id}>
                  <button
                    type="button"
                    disabled={selected}
                    onClick={() => onPick(exercise)}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left hover:bg-accent disabled:opacity-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{exercise.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {MUSCLE_LABEL[exercise.muscleGroup]} · {EQUIPMENT_LABEL[exercise.equipment]}
                        {exercise.isCustom && ' · своё'}
                      </span>
                    </span>
                    {selected && <Check className="size-5 text-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}
