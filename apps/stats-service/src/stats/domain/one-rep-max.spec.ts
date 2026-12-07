import { describe, expect, it } from '@jest/globals';
import { estimate1RM, MAX_REPS_FOR_1RM, roundToHalfKg } from './one-rep-max';

describe('estimate1RM (Epley)', () => {
  it('returns the weight itself for a single rep', () => {
    expect(estimate1RM(140, 1)).toBe(140);
  });

  it('applies weight × (1 + reps / 30) and rounds to 0.5 kg', () => {
    expect(estimate1RM(100, 5)).toBe(116.5); // 116.67
    expect(estimate1RM(60, 10)).toBe(80);
    expect(estimate1RM(62.5, 3)).toBe(69); // 68.75 → 69
  });

  it('still estimates at the 12-rep limit', () => {
    expect(MAX_REPS_FOR_1RM).toBe(12);
    expect(estimate1RM(50, 12)).toBe(70);
  });

  it('does not estimate above 12 reps', () => {
    expect(estimate1RM(50, 13)).toBeNull();
    expect(estimate1RM(20, 30)).toBeNull();
  });

  it('does not estimate without weight or reps', () => {
    expect(estimate1RM(0, 5)).toBeNull();
    expect(estimate1RM(100, 0)).toBeNull();
    expect(estimate1RM(-10, 5)).toBeNull();
  });
});

describe('roundToHalfKg', () => {
  it('rounds to the nearest half kilogram', () => {
    expect(roundToHalfKg(101.24)).toBe(101);
    expect(roundToHalfKg(101.26)).toBe(101.5);
    expect(roundToHalfKg(101.75)).toBe(102);
  });
});
