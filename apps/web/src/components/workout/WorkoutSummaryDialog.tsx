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
          <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-primary/15 text-3xl">
            💪
          </span>
          <DialogTitle className="text-xl">Тренировка завершена!</DialogTitle>
          <DialogDescription>{summary?.name}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2">
          <SummaryTile icon={Clock} label="Время" value={formatDuration(summary?.durationSec ?? 0)} />
          <SummaryTile icon={Dumbbell} label="Объём" value={formatVolume(summary?.totalVolumeKg ?? 0)} />
          <SummaryTile icon={Layers} label="Подходы" value={formatNumber(summary?.totalSets ?? 0, 0)} />
        </div>

        <section className="rounded-3xl border bg-card p-4" aria-live="polite">
          <h3 className="mb-3 flex items-center gap-2 font-semibold">
            <Trophy className="size-5 text-warning" />
            Новые рекорды
          </h3>
          {recordsPending ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Считаем рекорды…
            </p>
          ) : records.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              В этот раз без рекордов — статистика обновится в разделе «Прогресс».
            </p>
          ) : (
            <ul className="space-y-2">
              {records.map((r) => (
                <li
                  key={`${r.exercise.id}:${r.type}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-warning/10 px-3 py-2"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">🏆 {r.exercise.name}</span>
                    <span className="block text-xs text-muted-foreground">{RECORD_LABEL[r.type]}</span>
                  </span>
                  <span className="shrink-0 font-display font-extrabold text-warning">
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

function SummaryTile({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-3xl bg-secondary px-2 py-3 text-center">
      <Icon className="size-4 text-primary" />
      <span className="font-display text-lg leading-tight font-extrabold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
