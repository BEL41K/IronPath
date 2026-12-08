import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Dumbbell,
  Loader2,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/common';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useExerciseCatalog } from '@/hooks/useExerciseCatalog';
import { type PlanExerciseDraft, usePlanEditor } from '@/hooks/usePlanEditor';
import { errorMessage } from '@/lib/errors';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, PLAN_COLORS } from '@/lib/labels';
import { cn } from '@/lib/utils';

/** /plans/new and /plans/:id — plan editor (View). */
export function PlanEditorPage() {
  const { id } = useParams();
  const editor = usePlanEditor(id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const catalog = useExerciseCatalog(!pickerOpen);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { draft } = editor;

  if (editor.loading) return <ListSkeleton rows={4} />;
  if (editor.loadError) return <ErrorState message={errorMessage(editor.loadError)} />;
  if (editor.notFound) {
    return (
      <EmptyState
        icon={Dumbbell}
        title="План не найден"
        description="Возможно, он был удалён."
        action={
          <Button asChild variant="outline">
            <Link to="/plans">К списку планов</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5 pb-20">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="icon" aria-label="Назад к планам">
          <Link to="/plans">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-3xl font-extrabold">
          {editor.isNew ? 'Новый план' : draft.name || 'План'}
        </h1>
        {!editor.isNew && (
          <div className="flex gap-1">
            <Button
              size="sm"
              onClick={editor.start}
              disabled={editor.busy || editor.dirty || draft.exercises.length === 0}
            >
              <Play className="fill-current" />
              Начать
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Дублировать"
              onClick={editor.duplicate}
              disabled={editor.busy}
            >
              <Copy />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Удалить план"
              className="hover:text-destructive"
              onClick={() => setConfirmDelete(true)}
              disabled={editor.busy}
            >
              <Trash2 />
            </Button>
          </div>
        )}
      </div>

      <Card className="gap-4 px-5">
        <div className="space-y-2">
          <Label htmlFor="plan-name">Название</Label>
          <Input
            id="plan-name"
            value={draft.name}
            maxLength={80}
            onChange={(e) => editor.setName(e.target.value)}
            placeholder="Например, «Верх тела A»"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="plan-description">Описание</Label>
          <Textarea
            id="plan-description"
            value={draft.description}
            maxLength={500}
            onChange={(e) => editor.setDescription(e.target.value)}
            placeholder="Цель, разминка, заметки (необязательно)"
            className="min-h-16"
          />
        </div>
        <div className="space-y-2">
          <span className="text-sm font-medium">Цвет</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Цвет плана">
            {PLAN_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                role="radio"
                aria-checked={draft.color === color}
                aria-label={color}
                onClick={() => editor.setColor(color)}
                className={cn(
                  'size-9 rounded-full border-2 border-transparent transition-transform',
                  draft.color === color && 'scale-110 border-foreground',
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">Упражнения ({draft.exercises.length})</h2>
        {draft.exercises.length === 0 && (
          <EmptyState
            icon={Dumbbell}
            title="Пока пусто"
            description="Добавьте упражнения из каталога и задайте целевые подходы, повторы и вес."
          />
        )}
        {draft.exercises.map((item, index) => (
          <PlanExerciseCard
            key={item.key}
            item={item}
            index={index}
            isFirst={index === 0}
            isLast={index === draft.exercises.length - 1}
            onChange={(patch) => editor.updateExercise(item.key, patch)}
            onMove={(delta) => editor.move(item.key, delta)}
            onRemove={() => editor.removeExercise(item.key)}
          />
        ))}
        <Button
          variant="outline"
          size="lg"
          className="w-full border-dashed"
          onClick={() => setPickerOpen(true)}
        >
          <Plus />
          Добавить упражнение
        </Button>
      </section>

      {editor.error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {editor.error}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 border-t border-border/70 bg-card/95 px-4 py-3 backdrop-blur md:bottom-0 md:left-64">
        <div className="mx-auto flex max-w-[96rem] items-center justify-end gap-2 md:px-4">
          {editor.dirty && (
            <span className="mr-auto text-sm text-muted-foreground">Есть несохранённые изменения</span>
          )}
          <Button
            onClick={() => void editor.save()}
            disabled={editor.saving || (!editor.dirty && !editor.isNew)}
          >
            {editor.saving ? <Loader2 className="animate-spin" /> : <Save />}
            {editor.isNew ? 'Создать план' : 'Сохранить'}
          </Button>
        </div>
      </div>

      <ExercisePicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        exercises={catalog.exercises}
        loading={catalog.loading}
        selectedIds={draft.exercises.map((e) => e.exercise.id)}
        onPick={(exercise) => {
          editor.addExercise(exercise);
          setPickerOpen(false);
        }}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Удалить план?"
        description="План исчезнет из списка и календаря. История тренировок сохранится."
        confirmLabel="Удалить"
        destructive
        busy={editor.busy}
        onConfirm={() => void editor.remove()}
      />
    </div>
  );
}

function PlanExerciseCard({
  item,
  index,
  isFirst,
  isLast,
  onChange,
  onMove,
  onRemove,
}: {
  item: PlanExerciseDraft;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onChange(patch: Partial<PlanExerciseDraft>): void;
  onMove(delta: -1 | 1): void;
  onRemove(): void;
}) {
  const field = 'h-12 text-center font-display text-lg font-extrabold tabular-nums';
  return (
    <Card className="gap-3 px-4 py-4">
      <div className="flex items-center gap-2">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{item.exercise.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {MUSCLE_LABEL[item.exercise.muscleGroup]} · {EQUIPMENT_LABEL[item.exercise.equipment]}
          </p>
        </div>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Выше"
          disabled={isFirst}
          onClick={() => onMove(-1)}
        >
          <ArrowUp />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Ниже" disabled={isLast} onClick={() => onMove(1)}>
          <ArrowDown />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Убрать"
          className="hover:text-destructive"
          onClick={onRemove}
        >
          <X />
        </Button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        <NumberField
          label="Подходы"
          value={item.targetSets}
          className={field}
          inputMode="numeric"
          onChange={(v) => onChange({ targetSets: v })}
        />
        <NumberField
          label="Повторы"
          value={item.targetReps}
          className={field}
          inputMode="numeric"
          onChange={(v) => onChange({ targetReps: v })}
        />
        <NumberField
          label="Вес, кг"
          value={item.targetWeightKg}
          className={field}
          inputMode="decimal"
          placeholder="—"
          onChange={(v) => onChange({ targetWeightKg: v })}
        />
        <NumberField
          label="Отдых, с"
          value={item.restSeconds}
          className={field}
          inputMode="numeric"
          onChange={(v) => onChange({ restSeconds: v })}
        />
      </div>
      <Input
        value={item.notes}
        maxLength={300}
        onChange={(e) => onChange({ notes: e.target.value })}
        placeholder="Заметка: техника, темп…"
        aria-label={`Заметка к упражнению ${item.exercise.name}`}
      />
    </Card>
  );
}

function NumberField({
  label,
  value,
  onChange,
  className,
  inputMode,
  placeholder,
}: {
  label: string;
  value: string;
  onChange(value: string): void;
  className?: string;
  inputMode: 'numeric' | 'decimal';
  placeholder?: string;
}) {
  return (
    <label className="min-w-0 space-y-1">
      <span className="block truncate text-center text-xs font-medium text-muted-foreground">{label}</span>
      <Input
        value={value}
        inputMode={inputMode}
        placeholder={placeholder}
        className={className}
        onChange={(e) => onChange(e.target.value.replace(inputMode === 'numeric' ? /\D/g : /[^\d.,]/g, ''))}
      />
    </label>
  );
}
