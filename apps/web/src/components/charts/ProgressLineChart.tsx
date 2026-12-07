import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate, formatWeight } from '@/lib/format';

export interface ProgressPoint {
  date: string;
  maxWeightKg: number;
  estimated1RmKg: number;
}

const AXIS = { stroke: 'var(--muted-foreground)', fontSize: 11, tickLine: false, axisLine: false } as const;

/** Estimated 1RM and top-set weight over time (ФТ-12). */
export function ProgressLineChart({
  points,
  height = 260,
  compact = false,
}: {
  points: readonly ProgressPoint[];
  height?: number;
  compact?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={[...points]} margin={{ top: 8, right: 8, bottom: 0, left: compact ? -24 : -12 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={(d: string) => formatDate(d, 'd MMM')}
          minTickGap={24}
          {...AXIS}
        />
        <YAxis width={48} domain={['auto', 'auto']} {...AXIS} />
        <Tooltip
          contentStyle={{
            background: 'var(--popover)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--popover-foreground)',
          }}
          labelFormatter={(d) => formatDate(String(d), 'd MMMM yyyy')}
          formatter={(value) => formatWeight(Number(value))}
        />
        {!compact && <Legend wrapperStyle={{ fontSize: 12 }} />}
        <Line
          type="monotone"
          dataKey="estimated1RmKg"
          name="Расч. 1ПМ"
          stroke="var(--chart-1)"
          strokeWidth={2.5}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
        <Line
          type="monotone"
          dataKey="maxWeightKg"
          name="Макс. вес"
          stroke="var(--chart-2)"
          strokeWidth={2}
          dot={{ r: 2.5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
