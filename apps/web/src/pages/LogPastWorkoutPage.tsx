import { ArrowLeft, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { useExerciseCatalog } from '@/hooks/useExerciseCatalog';
import { useLogPastWorkout } from '@/hooks/useLogPastWorkout';
import { MUSCLE_LABEL } from '@/lib/labels';

/** /history/new — "Добавить прошедшую тренировку" (View). */
export function LogPastWorkoutPage() {
  const f = useLogPastWorkout();
  const [pickerOpen, setPickerOpen] = useState(false);
  const catalog = useExerciseCatalog(!pickerOpen);
  const cell = 'h-12 text-center font-display text-lg font-extrabold tabular-nums';

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon" aria-label="Назад к истории">
          <Link to="/history">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <h1 className="text-3xl font-extrabold">Прошедшая тренировка</h1>
      </div>

      <Card className="grid gap-4 px-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="past-name">Название</Label>
          <Input
            id="past-name"
            value={f.fields.name}
            maxLength={80}
            onChange={(e) => f.setName(e.target.value)}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="past-plan">По плану</Label>
          <NativeSelect id="past-plan" value={f.fields.planId} onChange={(e) => f.choosePlan(e.target.value)}>
            <option value="">Без плана</option>
            {f.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="past-date">Дата</Label>
            <Input
              id="past-date"
              type="date"
              max={f.today}
              value={f.fields.date}
              onChange={(e) => f.setDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="past-time">Начало</Label>
            <Input
              id="past-time"
              type="time"
              value={f.fields.time}
              onChange={(e) => f.setTime(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="past-duration">Длительность, мин</Label>
            <Input
              id="past-duration"
              inputMode="numeric"
              value={f.fields.durationMin}
              onChange={(e) => f.setDurationMin(e.target.value.replace(/\D/g, ''))}
            />
          </div>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="past-notes">Заметка</Label>
          <Textarea
            id="past-notes"
            value={f.fields.notes}
            maxLength={1000}
            onChange={(e) => f.setNotes(e.target.value)}
            placeholder="Необязательно"
            className="min-h-16"
          />
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">Упражнения</h2>
        {f.exercises.length === 0 && (
          <EmptyState
            icon={Plus}
            title="Добавьте упражнения"
            description="Выберите план выше — или добавьте упражнения вручную."
          />
        )}
        {f.exercises.map((e) => (
          <Card key={e.key} className="gap-3 px-4 py-4">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-primary">{e.exercise.name}</p>
                <p className="text-xs text-muted-foreground">{MUSCLE_LABEL[e.exercise.muscleGroup]}</p>
              </div>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Убрать упражнение"
                onClick={() => f.removeExercise(e.key)}
              >
                <X />
              </Button>
            </div>
            <div className="grid grid-cols-[1.75rem_1fr_1fr_2.25rem] gap-2 text-xs font-bold text-muted-foreground">
              <span className="text-center">№</span>
              <span className="text-center">Вес, кг</span>
              <span className="text-center">Повторы</span>
              <span />
            </div>
            {e.sets.map((s, i) => (
              <div key={s.key} className="grid grid-cols-[1.75rem_1fr_1fr_2.25rem] items-center gap-2">
                <span className="text-center text-sm font-bold text-muted-foreground">{i + 1}</span>
                <Input
                  aria-label={`Вес, подход ${i + 1}`}
                  inputMode="decimal"
                  placeholder="0"
                  className={cell}
                  value={s.weightKg}
                  onChange={(ev) =>
                    f.updateSet(e.key, s.key, { weightKg: ev.target.value.replace(/[^\d.,]/g, '') })
                  }
                />
                <Input
                  aria-label={`Повторы, подход ${i + 1}`}
                  inputMode="numeric"
                  placeholder="0"
                  className={cell}
                  value={s.reps}
                  onChange={(ev) => f.updateSet(e.key, s.key, { reps: ev.target.value.replace(/\D/g, '') })}
                />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Удалить подход ${i + 1}`}
                  onClick={() => f.removeSet(e.key, s.key)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button variant="secondary" onClick={() => f.addSet(e.key)}>
              <Plus />
              Подход
            </Button>
          </Card>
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

      {f.error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {f.error}
        </p>
      )}

      <Button size="lg" className="w-full" onClick={() => void f.submit()} disabled={f.saving}>
        {f.saving ? <Loader2 className="animate-spin" /> : <Save />}
        Сохранить в историю
      </Button>

      <ExercisePicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        exercises={catalog.exercises}
        loading={catalog.loading}
        selectedIds={f.exercises.map((e) => e.exercise.id)}
        onPick={(exercise) => {
          f.addExercise(exercise);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}
