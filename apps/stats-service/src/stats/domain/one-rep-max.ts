/** Above this many reps the Epley estimate is too inaccurate to be shown (SPEC §5.4). */
export const MAX_REPS_FOR_1RM = 12;

/** Rounds to the nearest 0.5 kg (the smallest common plate step). */
export function roundToHalfKg(value: number): number {
  return Math.round(value * 2) / 2;
}

/**
 * Estimated one-rep max by the Epley formula: `reps === 1 ? weight : weight × (1 + reps / 30)`.
 * Returns null when it cannot be estimated: no weight, no reps or more than 12 reps.
 */
export function estimate1RM(weightKg: number, reps: number): number | null {
  if (!(weightKg > 0) || !(reps > 0) || reps > MAX_REPS_FOR_1RM) return null;
  const estimate = reps === 1 ? weightKg : weightKg * (1 + reps / 30);
  return roundToHalfKg(estimate);
}
