import { cn } from '@/lib/utils';

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-display font-black', className)}>
      <svg viewBox="0 0 32 32" className="size-9 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="16" className="fill-primary" />
        <g className="fill-primary-foreground">
          <rect x="5" y="12.5" width="3" height="7" rx="1.5" />
          <rect x="24" y="12.5" width="3" height="7" rx="1.5" />
          <rect x="8.75" y="9.5" width="3.5" height="13" rx="1.75" />
          <rect x="19.75" y="9.5" width="3.5" height="13" rx="1.75" />
          <rect x="12" y="14.75" width="8" height="2.5" rx="1.25" />
        </g>
      </svg>
      {!compact && (
        <span className="text-2xl tracking-tight">
          Iron<span className="text-primary">Path</span>
        </span>
      )}
    </span>
  );
}
