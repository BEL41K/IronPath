import { BellRing, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { RestTimer } from '@/hooks/useRestTimer';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Floating rest timer shown after a set is ticked: countdown ring, ±15 s, skip. */
export function RestTimerOverlay({ timer }: { timer: RestTimer }) {
  if (!timer.visible) return null;
  const progress = timer.totalSec > 0 ? timer.remainingSec / timer.totalSec : 0;
  const radius = 22;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      role="timer"
      aria-live="polite"
      className={cn(
        'fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border bg-popover/95 p-3 shadow-2xl backdrop-blur animate-in fade-in slide-in-from-bottom-4 md:bottom-6 md:left-[calc(15rem+1.5rem)]',
        timer.finished && 'border-primary bg-primary text-primary-foreground',
      )}
    >
      <div className="relative size-14 shrink-0">
        <svg viewBox="0 0 52 52" className="size-14 -rotate-90">
          <circle
            cx="26"
            cy="26"
            r={radius}
            className="fill-none stroke-current opacity-15"
            strokeWidth="5"
          />
          <circle
            cx="26"
            cy="26"
            r={radius}
            className={cn(
              'fill-none stroke-primary transition-[stroke-dashoffset] duration-300',
              timer.finished && 'stroke-current',
            )}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        {timer.finished && <BellRing className="absolute inset-0 m-auto size-6 animate-bounce" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-xs text-muted-foreground', timer.finished && 'text-current/80')}>
          {timer.finished ? 'Отдых окончен — следующий подход!' : `Отдых · ${timer.label}`}
        </p>
        <p className="text-3xl leading-tight font-bold tabular-nums">{formatClock(timer.remainingSec)}</p>
      </div>
      {!timer.finished && (
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="icon" onClick={timer.subtract} aria-label="Минус 15 секунд">
            −15
          </Button>
          <Button variant="secondary" size="icon" onClick={timer.add} aria-label="Плюс 15 секунд">
            +15
          </Button>
        </div>
      )}
      <Button
        variant={timer.finished ? 'secondary' : 'ghost'}
        size="icon"
        onClick={timer.skip}
        aria-label="Пропустить отдых"
      >
        <SkipForward className="size-5" />
      </Button>
    </div>
  );
}
