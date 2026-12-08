import { Check, Loader2, Trash2 } from 'lucide-react';
import { type PointerEvent, useRef, useState } from 'react';
import type { SetValues } from '@/hooks/workout-model';
import { formatNumber, parseDecimal } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface SetRowProps {
  index: number;
  reps: number;
  weightKg: number;
  completed: boolean;
  pending: boolean;
  previous: SetValues | null;
  onToggle(values: SetValues): void;
  onCommit(values: SetValues): void;
  onDelete(): void;
}

const SWIPE_OPEN = -84;

function toText(value: number): string {
  return value === 0 ? '' : String(value).replace('.', ',');
}

/**
 * One row of the sets table: № | last time | kg | reps | ✓. Inputs keep local text while typing and
 * report values on blur / tick. Swipe left (or the trash button on wide screens) deletes the set.
 */
export function SetRow(props: SetRowProps) {
  const { index, completed, pending, previous } = props;
  const [weight, setWeight] = useState(toText(props.weightKg));
  const [reps, setReps] = useState(toText(props.reps));
  // Server values changed (own commit confirmed, refetch): adopt them. Done during render instead
  // of re-keying the row, so a tap on ✓ that blurs an input still lands on the same button.
  const [synced, setSynced] = useState({ weightKg: props.weightKg, reps: props.reps });
  if (synced.weightKg !== props.weightKg || synced.reps !== props.reps) {
    setSynced({ weightKg: props.weightKg, reps: props.reps });
    setWeight(toText(props.weightKg));
    setReps(toText(props.reps));
  }
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; base: number; active: boolean } | null>(null);

  function values(): SetValues {
    const w = parseDecimal(weight);
    const r = parseDecimal(reps);
    return {
      weightKg: w === null ? 0 : Math.min(1000, Math.max(0, Math.round(w * 4) / 4)),
      reps: r === null ? 0 : Math.min(1000, Math.max(0, Math.round(r))),
    };
  }

  function commit() {
    props.onCommit(values());
  }

  function fillFromPrevious() {
    if (!previous) return;
    setWeight(toText(previous.weightKg));
    setReps(toText(previous.reps));
    props.onCommit(previous);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'touch') return;
    drag.current = { x: e.clientX, y: e.clientY, base: offset, active: false };
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.active) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      d.active = true;
      setDragging(true);
      setDragging(true);
    }
    setOffset(Math.min(0, Math.max(SWIPE_OPEN - 20, d.base + dx)));
  }

  function onPointerEnd() {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    setDragging(false);
    setDragging(false);
    setOffset((o) => (o < SWIPE_OPEN / 2 ? SWIPE_OPEN : 0));
  }

  const inputClass =
    'h-12 w-full min-w-0 rounded-xl border-2 border-transparent bg-muted text-center font-display text-lg font-extrabold tabular-nums outline-none placeholder:text-muted-foreground/60 focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:opacity-60';

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {(offset !== 0 || dragging) && (
        <button
          type="button"
          onClick={props.onDelete}
          disabled={pending}
          className="absolute inset-y-0 right-0 flex w-20 items-center justify-center bg-destructive text-white"
          aria-label={`Удалить подход ${index + 1}`}
        >
          <Trash2 className="size-5" />
        </button>
      )}
      <div
        className={cn(
          'relative grid touch-pan-y grid-cols-[1.5rem_minmax(0,1fr)_4.5rem_3.75rem_3rem] items-center gap-1.5 bg-card px-1 py-1 transition-[transform,background-color] md:grid-cols-[2.25rem_minmax(0,1fr)_6rem_5rem_3rem_2.5rem] md:gap-2',
          completed && 'bg-[color-mix(in_oklab,var(--success)_14%,var(--card))]',
          dragging ? 'duration-0' : 'duration-200',
        )}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClick={() => offset !== 0 && setOffset(0)}
      >
        <span
          className={cn(
            'text-center font-display text-base font-extrabold text-muted-foreground',
            completed && 'text-success',
          )}
        >
          {index + 1}
        </span>
        <button
          type="button"
          onClick={fillFromPrevious}
          disabled={!previous || pending}
          className="truncate rounded-lg px-1 py-2 text-left text-base text-muted-foreground enabled:hover:text-foreground"
          title={previous ? 'Подставить значения прошлого раза' : undefined}
        >
          {previous ? `${formatNumber(previous.weightKg)} × ${previous.reps}` : '—'}
        </button>
        <input
          aria-label={`Вес, подход ${index + 1}`}
          inputMode="decimal"
          enterKeyHint="next"
          placeholder="0"
          className={inputClass}
          value={weight}
          disabled={pending}
          onChange={(e) => setWeight(e.target.value.replace(/[^\d.,]/g, ''))}
          onBlur={commit}
          onFocus={(e) => e.target.select()}
        />
        <input
          aria-label={`Повторы, подход ${index + 1}`}
          inputMode="numeric"
          enterKeyHint="done"
          placeholder="0"
          className={inputClass}
          value={reps}
          disabled={pending}
          onChange={(e) => setReps(e.target.value.replace(/\D/g, ''))}
          onBlur={commit}
          onFocus={(e) => e.target.select()}
        />
        <button
          type="button"
          onClick={() => props.onToggle(values())}
          disabled={pending}
          aria-pressed={completed}
          aria-label={completed ? `Снять отметку с подхода ${index + 1}` : `Отметить подход ${index + 1}`}
          className={cn(
            'flex size-12 items-center justify-center rounded-xl border-2 transition-colors',
            completed
              ? 'border-success bg-success text-white'
              : 'border-input bg-card text-muted-foreground hover:border-success hover:text-success',
          )}
        >
          {pending ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <Check className="size-6" strokeWidth={3} />
          )}
        </button>
        <button
          type="button"
          onClick={props.onDelete}
          disabled={pending}
          className="hidden size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive md:flex"
          aria-label={`Удалить подход ${index + 1}`}
        >
          <Trash2 className="size-5" />
        </button>
      </div>
    </div>
  );
}
