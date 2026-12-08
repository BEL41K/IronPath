import { Dumbbell, Loader2, Plus, Search, SearchX, Trash2, Trophy } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { EmptyState, ErrorState, PageHeader } from '@/components/common';
import { Chip } from '@/components/ExercisePicker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import type { CreateExerciseInput, Equipment, ExerciseType, MuscleGroup } from '@/generated/graphql';
import { useExercisesBrowser } from '@/hooks/useExercisesBrowser';
import { errorMessage } from '@/lib/errors';
import { formatDate, formatRecordValue } from '@/lib/format';
import {
  EQUIPMENT,
  EQUIPMENT_LABEL,
  EXERCISE_TYPE_LABEL,
  MUSCLE_GROUPS,
  MUSCLE_LABEL,
  RECORD_LABEL,
} from '@/lib/labels';

/** /exercises — catalog (View). */
export default function ExercisesPage() {
  const b = useExercisesBrowser();
  const [createOpen, setCreateOpen] = useState(false);
  const selected = b.selected;

  return (
    <div>
      <PageHeader
        title="Упражнения"
        description="Каталог упражнений и ваши собственные"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus />
            Своё упражнение
          </Button>
        }
      />

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={b.search}
            onChange={(e) => b.setSearch(e.target.value)}
            placeholder="Поиск по названию"
            className="pl-9"
            aria-label="Поиск по названию"
          />
        </div>
        <div className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={b.muscleGroup === null} onClick={() => b.setMuscleGroup(null)}>
            Все мышцы
          </Chip>
          {MUSCLE_GROUPS.map((g) => (
            <Chip
              key={g}
              active={b.muscleGroup === g}
              onClick={() => b.setMuscleGroup(b.muscleGroup === g ? null : g)}
            >
              {MUSCLE_LABEL[g]}
            </Chip>
          ))}
        </div>
        <div className="-mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={b.equipment === null} onClick={() => b.setEquipment(null)}>
            Любое оборудование
          </Chip>
          {EQUIPMENT.map((eq) => (
            <Chip
              key={eq}
              active={b.equipment === eq}
              onClick={() => b.setEquipment(b.equipment === eq ? null : eq)}
            >
              {EQUIPMENT_LABEL[eq]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mt-5">
        {b.loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="h-24 rounded-3xl" />
            ))}
          </div>
        ) : b.error && b.exercises.length === 0 ? (
          <ErrorState message={errorMessage(b.error)} onRetry={b.refetch} />
        ) : b.exercises.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Ничего не найдено"
            description="Измените запрос или фильтры — или создайте своё упражнение."
            action={
              <Button variant="outline" onClick={b.resetFilters}>
                Сбросить фильтры
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {b.exercises.map((exercise) => (
              <button
                key={exercise.id}
                type="button"
                className="text-left"
                onClick={() => b.select(exercise)}
              >
                <Card className="h-full gap-2 px-4 py-4 transition-colors hover:border-primary/40">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold">{exercise.name}</span>
                    {exercise.isCustom && <Badge variant="secondary">своё</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline">{MUSCLE_LABEL[exercise.muscleGroup]}</Badge>
                    <Badge variant="outline" className="text-muted-foreground">
                      {EQUIPMENT_LABEL[exercise.equipment]}
                    </Badge>
                  </div>
                </Card>
              </button>
            ))}
          </div>
        )}
      </div>

      <Sheet open={selected !== null} onOpenChange={(open) => !open && b.select(null)}>
        <SheetContent>
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription>
                  {MUSCLE_LABEL[selected.muscleGroup]} · {EQUIPMENT_LABEL[selected.equipment]} ·{' '}
                  {EXERCISE_TYPE_LABEL[selected.type]}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-6 px-5 pb-8">
                {selected.secondaryMuscles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-sm text-muted-foreground">Также работают:</span>
                    {selected.secondaryMuscles.map((m) => (
                      <Badge key={m} variant="secondary">
                        {MUSCLE_LABEL[m]}
                      </Badge>
                    ))}
                  </div>
                )}
                <section>
                  <h3 className="mb-2 text-lg font-extrabold">Техника</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {selected.instructions || 'Описание техники не добавлено.'}
                  </p>
                </section>
                <section>
                  <h3 className="mb-2 flex items-center gap-2 text-lg font-extrabold">
                    <Trophy className="size-4 text-warning" />
                    Ваши рекорды
                  </h3>
                  {b.detailsLoading ? (
                    <Skeleton className="h-16 w-full" />
                  ) : b.selectedRecords.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Пока нет — выполните упражнение в тренировке.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-2 gap-2">
                      {b.selectedRecords.map((r) => (
                        <li key={r.type} className="rounded-2xl bg-secondary px-3 py-2">
                          <span className="block text-xs text-muted-foreground">{RECORD_LABEL[r.type]}</span>
                          <span className="block font-display text-lg font-extrabold">
                            {formatRecordValue(r.type, r.value, r.reps)}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {formatDate(r.achievedAt, 'd MMM yyyy')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section>
                  <h3 className="mb-2 text-lg font-extrabold">Прогресс за полгода</h3>
                  {b.detailsLoading ? (
                    <Skeleton className="h-44 w-full" />
                  ) : b.selectedProgress.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Недостаточно данных для графика.</p>
                  ) : (
                    <ProgressLineChart points={b.selectedProgress} height={180} compact />
                  )}
                </section>
                {selected.isCustom && (
                  <Button
                    variant="outline"
                    className="w-full text-destructive hover:text-destructive"
                    disabled={b.deleting}
                    onClick={() => void b.remove(selected)}
                  >
                    <Trash2 />
                    Удалить упражнение
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CreateExerciseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        busy={b.creating}
        onSubmit={async (input) => {
          const error = await b.create(input);
          if (!error) setCreateOpen(false);
          return error;
        }}
      />
    </div>
  );
}

function CreateExerciseDialog({
  open,
  onOpenChange,
  busy,
  onSubmit,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  busy: boolean;
  onSubmit(input: CreateExerciseInput): Promise<string | null>;
}) {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('CHEST');
  const [equipment, setEquipment] = useState<Equipment>('DUMBBELL');
  const [type, setType] = useState<ExerciseType>('WEIGHT_REPS');
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Название — минимум 2 символа');
      return;
    }
    const result = await onSubmit({
      name: name.trim(),
      muscleGroup,
      equipment,
      type,
      instructions: instructions.trim() || null,
    });
    setError(result);
    if (!result) {
      setName('');
      setInstructions('');
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Своё упражнение</DialogTitle>
            <DialogDescription>Будет видно только вам</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="ex-name">Название</Label>
            <Input id="ex-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="ex-muscle">Группа мышц</Label>
              <NativeSelect
                id="ex-muscle"
                value={muscleGroup}
                onChange={(e) => setMuscleGroup(e.target.value as MuscleGroup)}
              >
                {MUSCLE_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {MUSCLE_LABEL[g]}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ex-equipment">Оборудование</Label>
              <NativeSelect
                id="ex-equipment"
                value={equipment}
                onChange={(e) => {
                  const value = e.target.value as Equipment;
                  setEquipment(value);
                  setType(value === 'BODYWEIGHT' ? 'BODYWEIGHT_REPS' : 'WEIGHT_REPS');
                }}
              >
                {EQUIPMENT.map((eq) => (
                  <option key={eq} value={eq}>
                    {EQUIPMENT_LABEL[eq]}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ex-type">Тип</Label>
            <NativeSelect id="ex-type" value={type} onChange={(e) => setType(e.target.value as ExerciseType)}>
              {(Object.keys(EXERCISE_TYPE_LABEL) as ExerciseType[]).map((t) => (
                <option key={t} value={t}>
                  {EXERCISE_TYPE_LABEL[t]}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ex-instructions">Техника</Label>
            <Textarea
              id="ex-instructions"
              value={instructions}
              maxLength={2000}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Необязательно"
            />
          </div>
          {error && (
            <p role="alert" className="rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Dumbbell />}
              Создать
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
