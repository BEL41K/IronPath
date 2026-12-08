import { ArrowLeft, Check, Clock, Dumbbell, Layers, NotebookPen, Trash2, Trophy, Weight } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { EmptyState, ErrorState, ListSkeleton, StatCard } from '@/components/common';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSessionDetail } from '@/hooks/useHistory';
import { errorMessage } from '@/lib/errors';
import {
  formatDateTimeHuman,
  formatDuration,
  formatNumber,
  formatRecordValue,
  formatVolume,
} from '@/lib/format';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, RECORD_LABEL } from '@/lib/labels';
import { cn } from '@/lib/utils';

/** /history/:id — workout details (View). */
export function SessionDetailPage() {
  const { id = '' } = useParams();
  const d = useSessionDetail(id);
  const [confirm, setConfirm] = useState(false);
  const s = d.session;

  if (d.loading) return <ListSkeleton rows={4} />;
  if (d.error && !s) return <ErrorState message={errorMessage(d.error)} />;
  if (!s) {
    return (
      <EmptyState
        icon={Dumbbell}
        title="Тренировка не найдена"
        action={
          <Button asChild variant="outline">
            <Link to="/history">К истории</Link>
          </Button>
        }
      />
    );
  }

  const inProgress = s.status === 'IN_PROGRESS';

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2">
        <Button asChild variant="ghost" size="icon" aria-label="Назад к истории">
          <Link to="/history">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-extrabold">{s.name}</h1>
          <p className="text-sm text-muted-foreground">
            {formatDateTimeHuman(s.startedAt)}
            {s.plan && ` · план «${s.plan.name}»`}
          </p>
        </div>
        {inProgress ? (
          <Button asChild size="sm">
            <Link to="/workout">Продолжить</Link>
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Удалить тренировку"
            className="hover:text-destructive"
            onClick={() => setConfirm(true)}
          >
            <Trash2 />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard
          compact
          label="Время"
          value={formatDuration(s.durationSec ?? 0)}
          icon={Clock}
          tone="green"
        />
        <StatCard compact label="Объём" value={formatVolume(s.totalVolumeKg)} icon={Weight} tone="violet" />
        <StatCard compact label="Подходы" value={s.totalSets} icon={Layers} tone="blue" />
      </div>

      {s.newRecords.length > 0 && (
        <Card className="border-transparent bg-tint-orange shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="size-5 text-warning" />
              Рекорды этой тренировки
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2">
              {s.newRecords.map((r) => (
                <li
                  key={`${r.exercise.id}:${r.type}`}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-card px-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{r.exercise.name}</span>
                    <span className="block text-sm text-muted-foreground">{RECORD_LABEL[r.type]}</span>
                  </span>
                  <span className="shrink-0 font-display text-lg font-extrabold text-warning">
                    {formatRecordValue(r.type, r.value, r.reps)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {s.notes && (
        <Card className="flex-row items-start gap-3 px-5">
          <NotebookPen className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <p className="text-sm whitespace-pre-line">{s.notes}</p>
        </Card>
      )}

      <section className="space-y-3">
        {s.exercises.map((e) => (
          <Card key={e.exercise.id} className="gap-3 py-4">
            <div className="px-4">
              <h2 className="text-lg font-extrabold">{e.exercise.name}</h2>
              <p className="text-xs text-muted-foreground">
                {MUSCLE_LABEL[e.exercise.muscleGroup]} · {EQUIPMENT_LABEL[e.exercise.equipment]}
              </p>
            </div>
            <div className="px-4">
              <div className="grid grid-cols-[2rem_1fr_1fr_2rem] gap-2 border-b pb-1.5 text-xs font-bold text-muted-foreground">
                <span>№</span>
                <span>Вес</span>
                <span>Повторы</span>
                <span />
              </div>
              {e.sets.length === 0 ? (
                <p className="py-2 text-sm text-muted-foreground">Без подходов</p>
              ) : (
                e.sets.map((set, i) => (
                  <div
                    key={set.id}
                    className={cn(
                      'grid grid-cols-[2rem_1fr_1fr_2rem] items-center gap-2 py-2 text-base',
                      !set.completed && 'text-muted-foreground line-through',
                    )}
                  >
                    <span className="font-semibold">{i + 1}</span>
                    <span>{formatNumber(set.weightKg)} кг</span>
                    <span>× {set.reps}</span>
                    {set.completed ? <Check className="size-4 text-success" /> : <span />}
                  </div>
                ))
              )}
            </div>
          </Card>
        ))}
        {s.exercises.length === 0 && <Badge variant="secondary">Без упражнений</Badge>}
      </section>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Удалить тренировку?"
        description="Тренировка исчезнет из истории, статистика и рекорды будут пересчитаны."
        confirmLabel="Удалить"
        destructive
        busy={d.deleting}
        onConfirm={() => void d.remove()}
      />
    </div>
  );
}
