import { cn } from '@/lib/utils';

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-extrabold tracking-tight', className)}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-primary/15" />
        <g className="fill-primary">
          <rect x="4" y="11" width="4" height="10" rx="1.5" />
          <rect x="24" y="11" width="4" height="10" rx="1.5" />
          <rect x="8.5" y="8" width="3.5" height="16" rx="1.5" />
          <rect x="20" y="8" width="3.5" height="16" rx="1.5" />
          <rect x="12" y="14.5" width="8" height="3" rx="1" />
        </g>
      </svg>
      {!compact && (
        <span className="text-xl">
          Iron<span className="text-primary">Path</span>
        </span>
      )}
    </span>
  );
}
