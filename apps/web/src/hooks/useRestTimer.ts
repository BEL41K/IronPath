import { useCallback, useEffect, useRef, useState } from 'react';

export interface RestTimerState {
  /** Epoch ms when the rest ends; null when the timer is hidden. */
  endsAt: number | null;
  totalSec: number;
  label: string;
}

const STEP_SEC = 15;

/** Short double beep through Web Audio (no asset needed); silently skipped where unsupported. */
function beep(): void {
  try {
    const ctx = new AudioContext();
    [0, 0.25].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.22);
    });
    window.setTimeout(() => void ctx.close(), 800);
  } catch {
    // Audio is a nice-to-have: blocked autoplay or no AudioContext must not break the workout.
  }
}

/**
 * Floating rest timer after a set is ticked (ФТ-08): restSeconds of the exercise, ±15 s, skip,
 * vibration + sound at the end. Based on an absolute deadline, so it survives tab throttling.
 */
export function useRestTimer() {
  const [state, setState] = useState<RestTimerState>({ endsAt: null, totalSec: 0, label: '' });
  const [now, setNow] = useState(() => Date.now());
  const firedFor = useRef<number | null>(null);

  const running = state.endsAt !== null;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [running]);

  const remainingSec = state.endsAt === null ? 0 : Math.max(0, Math.ceil((state.endsAt - now) / 1000));
  const finished = running && remainingSec === 0;

  useEffect(() => {
    if (!finished || state.endsAt === null || firedFor.current === state.endsAt) return;
    firedFor.current = state.endsAt;
    navigator.vibrate?.([250, 120, 250]);
    beep();
    const hide = window.setTimeout(() => setState((s) => ({ ...s, endsAt: null })), 4000);
    return () => window.clearTimeout(hide);
  }, [finished, state.endsAt]);

  const start = useCallback((seconds: number, label: string) => {
    if (seconds <= 0) return;
    const t = Date.now();
    setNow(t);
    setState({ endsAt: t + seconds * 1000, totalSec: seconds, label });
  }, []);

  const adjust = useCallback((deltaSec: number) => {
    setState((s) => {
      if (s.endsAt === null) return s;
      const endsAt = Math.max(Date.now() + 1000, s.endsAt + deltaSec * 1000);
      return { ...s, endsAt, totalSec: Math.max(1, s.totalSec + deltaSec) };
    });
  }, []);

  const skip = useCallback(() => setState((s) => ({ ...s, endsAt: null })), []);

  return {
    visible: running,
    finished,
    remainingSec,
    totalSec: state.totalSec,
    label: state.label,
    start,
    add: () => adjust(STEP_SEC),
    subtract: () => adjust(-STEP_SEC),
    skip,
  };
}

export type RestTimer = ReturnType<typeof useRestTimer>;
