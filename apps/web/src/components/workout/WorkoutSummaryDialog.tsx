import { Clock, Dumbbell, Layers, Loader2, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { SessionRecord } from '@/hooks/useSessionRecords';
import { formatDuration, formatNumber, formatRecordValue, formatVolume } from '@/lib/format';
import { RECORD_LABEL } from '@/lib/labels';
import { cn } from '@/lib/utils';

export interface WorkoutSummary {
  id: string;
  name: string;
  durationSec: number | null;
  totalVolumeKg: number;
  totalSets: number;
}

export interface WorkoutSummaryDialogProps {
  summary: WorkoutSummary | null;
  recordsPending: boolean;
  records: readonly SessionRecord[];
  onOpenDetails(): void;
  onDone(): void;
}

/** Post-workout summary (ФТ-09, ФТ-14): duration, volume, sets and the new personal records. */
export function WorkoutSummaryDialog({
  summary,
  recordsPending,
  records,
  onOpenDetails,
  onDone,
}: WorkoutSummaryDialogProps) {
  return (
    <Dialog open={summary !== null} onOpenChange={(open) => !open && onDone()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="items-center pr-0 text-center">
          <span className="mb-1 flex size-16 items-center justify-center rounded-full bg-tint-orange text-4xl">
            💪
          </span>
          <DialogTitle>Тренировка завершена!</DialogTitle>
          <DialogDescription>{summary?.name}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2">
          <SummaryTile
            icon={Clock}
            label="Время"
            value={formatDuration(summary?.durationSec ?? 0)}
            tone="bg-tint-green"
          />
          <SummaryTile
            icon={Dumbbell}
            label="Объём"
            value={formatVolume(summary?.totalVolumeKg ?? 0)}
            tone="bg-tint-violet"
          />
          <SummaryTile
            icon={Layers}
            label="Подходы"
            value={formatNumber(summary?.totalSets ?? 0, 0)}
            tone="bg-tint-blue"
          />
        </div>

        <section className="rounded-3xl bg-tint-orange p-4" aria-live="polite">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
            <Trophy className="size-5 text-warning" />
            Новые рекорды
          </h3>
          {recordsPending ? (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Считаем рекорды…
            </p>
          ) : records.length === 0 ? (
            <p className="text-muted-foreground">
              В этот раз без рекордов — статистика обновится в разделе «Прогресс».
            </p>
          ) : (
            <ul className="space-y-2">
              {records.map((r) => (
                <li
                  key={`${r.exercise.id}:${r.type}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3"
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
          )}
        </section>

        <DialogFooter>
          <Button variant="outline" onClick={onOpenDetails}>
            Подробнее
          </Button>
          <Button onClick={onDone}>Готово</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SummaryTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-1 rounded-3xl px-2 py-3 text-center', tone)}>
      <Icon className="size-5 text-foreground/70" />
      <span className="font-display text-xl leading-tight font-extrabold">{value}</span>
      <span className="text-sm text-foreground/70">{label}</span>
    </div>
  );
}
