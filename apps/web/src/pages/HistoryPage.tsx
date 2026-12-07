import { ChevronRight, Clock, History, Layers, Loader2, Plus, Weight } from 'lucide-react';
import { Link } from 'react-router';
import { ColorDot, EmptyState, ErrorState, ListSkeleton, PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useHistory } from '@/hooks/useHistory';
import { errorMessage } from '@/lib/errors';
import { formatDateTimeHuman, formatDuration, formatVolume, plural } from '@/lib/format';

/** /history — completed workouts feed (View). */
export function HistoryPage() {
  const h = useHistory();

  return (
    <div>
      <PageHeader
        title="История"
        description={
          h.total > 0
            ? `${h.total} ${plural(h.total, ['тренировка', 'тренировки', 'тренировок'])}`
            : undefined
        }
        actions={
          <Button asChild variant="outline">
            <Link to="/history/new">
              <Plus />
              Добавить прошедшую
            </Link>
          </Button>
        }
      />

      {h.loading ? (
        <ListSkeleton rows={5} />
      ) : h.error && h.items.length === 0 ? (
        <ErrorState message={errorMessage(h.error)} onRetry={h.refetch} />
      ) : h.items.length === 0 ? (
        <EmptyState
          icon={History}
          title="Тренировок пока нет"
          description="Завершённые тренировки появятся здесь. Можно добавить и прошедшую — задним числом."
          action={
            <Button asChild>
              <Link to="/workout">Начать тренировку</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {h.items.map((s) => {
            const records = s.newRecords.length;
            const names = s.exercises.map((e) => e.exercise.name);
            return (
              <Link key={s.id} to={`/history/${s.id}`} className="block">
                <Card className="gap-2 px-4 py-4 transition-colors hover:border-primary/40">
                  <div className="flex items-start gap-3">
                    <ColorDot color={s.plan?.color} className="mt-1.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-semibold">{s.name}</h2>
                        {records > 0 && (
                          <Badge variant="warning">
                            🏆 {records} {plural(records, ['рекорд', 'рекорда', 'рекордов'])}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{formatDateTimeHuman(s.startedAt)}</p>
                    </div>
                    <ChevronRight className="mt-1 size-5 shrink-0 text-muted-foreground" />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 pl-6 text-sm tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="size-4 text-muted-foreground" />
                      {formatDuration(s.durationSec ?? 0)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Weight className="size-4 text-muted-foreground" />
                      {formatVolume(s.totalVolumeKg)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="size-4 text-muted-foreground" />
                      {s.totalSets} {plural(s.totalSets, ['подход', 'подхода', 'подходов'])}
                    </span>
                  </div>
                  {names.length > 0 && (
                    <p className="truncate pl-6 text-xs text-muted-foreground">{names.join(' · ')}</p>
                  )}
                </Card>
              </Link>
            );
          })}
          {h.hasMore && (
            <Button variant="outline" className="w-full" onClick={h.loadMore} disabled={h.loadingMore}>
              {h.loadingMore && <Loader2 className="animate-spin" />}
              Показать ещё
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
