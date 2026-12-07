import { addDays, format, isAfter, startOfWeek, subWeeks } from 'date-fns';
import { useMemo } from 'react';
import { formatDate, formatVolume, plural, toDateScalar } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface ActivityDayPoint {
  date: string;
  workouts: number;
  volumeKg: number;
}

const WEEKS = 26;
const LEVEL_CLASS = ['bg-muted', 'bg-primary/25', 'bg-primary/50', 'bg-primary/75', 'bg-primary'];
const ROW_LABELS = ['Пн', '', 'Ср', '', 'Пт', '', ''];

/** GitHub-style activity heatmap for the last half-year (presentational). */
export function ActivityHeatmap({ days, today }: { days: readonly ActivityDayPoint[]; today: Date }) {
  const { columns, months } = useMemo(() => {
    const byDate = new Map(days.map((d) => [d.date, d]));
    const maxVolume = Math.max(1, ...days.map((d) => d.volumeKg));
    const first = startOfWeek(subWeeks(today, WEEKS - 1), { weekStartsOn: 1 });
    const cols = Array.from({ length: WEEKS }, (_, w) =>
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
    return { columns: cols, months: monthLabels };
  }, [days, today]);

  return (
    <div className="flex gap-1.5">
      <div className="grid shrink-0 grid-rows-[auto_repeat(7,minmax(0,1fr))] gap-[3px] pt-px text-[10px] leading-none text-muted-foreground">
        <span className="h-3" />
        {ROW_LABELS.map((label, i) => (
          <span key={i} className="flex items-center">
            {label}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="mb-[3px] grid h-3 grid-cols-[repeat(26,minmax(0,1fr))] gap-[3px] text-[10px] leading-none text-muted-foreground">
          {months.map((m, i) => (
            <span key={i} className="overflow-visible whitespace-nowrap">
              {m}
            </span>
          ))}
        </div>
        <div className="grid grid-flow-col grid-cols-[repeat(26,minmax(0,1fr))] grid-rows-7 gap-[3px]">
          {columns.flat().map((cell) => (
            <span
              key={cell.key}
              className={cn(
                'aspect-square rounded-[3px]',
                cell.future ? 'bg-transparent' : LEVEL_CLASS[cell.level],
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
