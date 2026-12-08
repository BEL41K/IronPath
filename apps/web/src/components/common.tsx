import { AlertTriangle, type LucideIcon, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 md:mb-6">
      <div className="min-w-0">
        <h1 className="text-3xl font-extrabold md:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 text-base text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center',
        className,
      )}
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-tint-orange text-primary">
        <Icon className="size-7" />
      </span>
      <div>
        <p className="font-display text-lg font-extrabold">{title}</p>
        {description && <p className="mt-1 max-w-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-8 text-center">
      <AlertTriangle className="size-6 text-destructive" />
      <p>{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw />
          Повторить
        </Button>
      )}
    </div>
  );
}

export type StatTone = 'orange' | 'blue' | 'green' | 'violet';

const TONE: Record<StatTone, { tile: string; icon: string }> = {
  orange: { tile: 'bg-tint-orange', icon: 'bg-chart-1 text-white' },
  blue: { tile: 'bg-tint-blue', icon: 'bg-chart-2 text-white' },
  green: { tile: 'bg-tint-green', icon: 'bg-chart-3 text-white' },
  violet: { tile: 'bg-tint-violet', icon: 'bg-chart-4 text-white' },
};

/** Metric tile: tinted background, an icon in a coloured circle, a large rounded number. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  accent = false,
  compact = false,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: StatTone;
  accent?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const palette = TONE[tone ?? (accent ? 'orange' : 'blue')];
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-3xl',
        palette.tile,
        compact ? 'gap-1 p-4' : 'gap-1.5 p-4 sm:p-5',
        className,
      )}
    >
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-2.5">
        {Icon && (
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-full',
              palette.icon,
              compact ? 'size-8' : 'size-10',
            )}
          >
            <Icon className={compact ? 'size-4' : 'size-5'} strokeWidth={2.25} />
          </span>
        )}
        <span className="text-sm leading-tight font-semibold text-foreground/75">{label}</span>
      </div>
      <div
        className={cn(
          'font-display leading-tight font-extrabold tabular-nums',
          compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl',
        )}
      >
        {value}
      </div>
      {hint && <div className="text-sm text-foreground/65">{hint}</div>}
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-muted p-5">
      <Skeleton className="h-10 w-28 rounded-full bg-background/70" />
      <Skeleton className="h-8 w-20 bg-background/70" />
    </div>
  );
}

export function ListSkeleton({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-3xl" />
      ))}
    </div>
  );
}

export function ColorDot({ color, className }: { color: string | null | undefined; className?: string }) {
  return (
    <span
      className={cn('inline-block size-3 shrink-0 rounded-full bg-primary', className)}
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}
