import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MuscleGroup } from '@/generated/graphql';
import { formatDate, formatVolume } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';

const AXIS = { stroke: 'var(--muted-foreground)', fontSize: 13, tickLine: false, axisLine: false } as const;
const TOOLTIP = {
  contentStyle: {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--popover-foreground)',
  },
  cursor: { fill: 'var(--accent)', opacity: 0.4 },
} as const;

const compactKg = (v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}т` : String(Math.round(v)));

/** Weekly training volume (ФТ-13). */
export function WeeklyVolumeChart({
  weeks,
}: {
  weeks: readonly { weekStart: string; totalVolumeKg: number; workouts: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={[...weeks]} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="weekStart"
          tickFormatter={(d: string) => formatDate(d, 'd.MM')}
          minTickGap={16}
          {...AXIS}
        />
        <YAxis tickFormatter={compactKg} width={52} {...AXIS} />
        <Tooltip
          {...TOOLTIP}
          labelFormatter={(d) => `Неделя с ${formatDate(String(d), 'd MMMM')}`}
          formatter={(value, _name, item) => [
            `${formatVolume(Number(value))} · тренировок: ${(item.payload as { workouts: number }).workouts}`,
            'Объём',
          ]}
        />
        <Bar dataKey="totalVolumeKg" fill="var(--chart-1)" radius={[8, 8, 8, 8]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Volume by muscle group as a horizontal bar chart (ФТ-13). */
export function MuscleDistributionChart({
  muscles,
}: {
  muscles: readonly { muscleGroup: MuscleGroup; volumeKg: number; sets: number }[];
}) {
  const data = muscles.map((m) => ({ ...m, label: MUSCLE_LABEL[m.muscleGroup] }));
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="label" width={110} {...AXIS} />
        <Tooltip
          {...TOOLTIP}
          formatter={(value, _name, item) => [
            `${formatVolume(Number(value))} · подходов: ${(item.payload as { sets: number }).sets}`,
            'Объём',
          ]}
        />
        <Bar dataKey="volumeKg" fill="var(--chart-2)" radius={[0, 8, 8, 0]} barSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
}
