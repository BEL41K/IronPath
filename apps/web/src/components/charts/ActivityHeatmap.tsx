import { addDays, format, isAfter, startOfWeek, subWeeks } from 'date-fns';
import { useMemo } from 'react';
import { formatDate, formatVolume, plural, toDateScalar } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface ActivityDayPoint {
  date: string;
  workouts: number;
  volumeKg: number;
}

const LEVEL_CLASS = ['bg-muted', 'bg-primary/30', 'bg-primary/55', 'bg-primary/80', 'bg-primary'];
const ROW_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

/** GitHub-style activity heatmap: one column per week, one cell per day (presentational). */
export function ActivityHeatmap({
  days,
  today,
  weeks = 26,
}: {
  days: readonly ActivityDayPoint[];
  today: Date;
  weeks?: number;
}) {
  const { columns, months } = useMemo(() => {
    const byDate = new Map(days.map((d) => [d.date, d]));
    const maxVolume = Math.max(1, ...days.map((d) => d.volumeKg));
    const first = startOfWeek(subWeeks(today, weeks - 1), { weekStartsOn: 1 });
    const cols = Array.from({ length: weeks }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const date = addDays(first, w * 7 + d);
        const key = toDateScalar(date);
        const point = byDate.get(key);
        const level =
          !point || point.workouts === 0
            ? 0
            : Math.min(4, 1 + Math.floor((point.volumeKg / maxVolume) * 3.99));
        return { key, future: isAfter(date, today), point, level };
      }),
    );
    const monthLabels = cols.map((_, i) => {
      const month = format(addDays(first, i * 7), 'LLL');
      const prev = i > 0 ? format(addDays(first, (i - 1) * 7), 'LLL') : null;
      return month !== prev ? month.replace('.', '') : '';
    });
    // A partial first month would collide with the next label — keep only the later one.
    const next = monthLabels.findIndex((m, i) => i > 0 && m !== '');
    if (next > 0 && next < 3) monthLabels[0] = '';
    return { columns: cols, months: monthLabels };
  }, [days, today, weeks]);

  const grid = { gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` };

  return (
    <div className="flex gap-2">
      <div className="grid shrink-0 grid-rows-[1.5rem_repeat(7,minmax(0,1fr))] gap-1 text-sm font-semibold text-muted-foreground">
        <span />
        {ROW_LABELS.map((label) => (
          <span key={label} className="flex items-center">
            {label}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 grid h-5 gap-1 text-sm font-semibold text-muted-foreground" style={grid}>
          {months.map((m, i) => (
            <span key={i} className="overflow-visible whitespace-nowrap">
              {m}
            </span>
          ))}
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1" style={grid}>
          {columns.flat().map((cell) => (
            <span
              key={cell.key}
              className={cn(
                'aspect-square rounded-md',
                cell.future ? 'bg-transparent' : LEVEL_CLASS[cell.level],
                cell.key === toDateScalar(today) &&
                  'ring-2 ring-foreground/70 ring-offset-1 ring-offset-card',
              )}
              title={
                cell.future
                  ? undefined
                  : cell.point && cell.point.workouts > 0
                    ? `${formatDate(cell.key, 'd MMMM')}: ${cell.point.workouts} ${plural(cell.point.workouts, ['тренировка', 'тренировки', 'тренировок'])}, ${formatVolume(cell.point.volumeKg)}`
                    : `${formatDate(cell.key, 'd MMMM')}: отдых`
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Legend for the heatmap: "less → more" scale. */
export function HeatmapLegend() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
      меньше
      {LEVEL_CLASS.map((c) => (
        <span key={c} className={cn('size-4 rounded', c)} />
      ))}
      больше
    </span>
  );
}
