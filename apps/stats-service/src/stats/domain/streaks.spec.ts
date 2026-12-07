import { describe, expect, it } from '@jest/globals';
import { computeStreaks } from './streaks';

describe('computeStreaks', () => {
  it('is zero without workouts', () => {
    expect(computeStreaks([], '2026-12-07')).toEqual({ currentStreakWeeks: 0, longestStreakWeeks: 0 });
  });

  it('counts consecutive weeks up to the current one', () => {
    expect(computeStreaks(['2026-11-23', '2026-11-30', '2026-12-07'], '2026-12-07')).toEqual({
      currentStreakWeeks: 3,
      longestStreakWeeks: 3,
    });
  });

  it('does not break the current streak while this week has no workout yet', () => {
    expect(computeStreaks(['2026-11-23', '2026-11-30'], '2026-12-07')).toEqual({
      currentStreakWeeks: 2,
      longestStreakWeeks: 2,
    });
  });

  it('is broken when neither this nor the previous week has a workout', () => {
    expect(computeStreaks(['2026-11-16', '2026-11-23'], '2026-12-07')).toEqual({
      currentStreakWeeks: 0,
      longestStreakWeeks: 2,
    });
  });

  it('keeps the longest streak from history separately from the current one', () => {
    const weeks = ['2026-09-07', '2026-09-14', '2026-09-21', '2026-09-28', '2026-11-30', '2026-12-07'];
    expect(computeStreaks(weeks, '2026-12-07')).toEqual({ currentStreakWeeks: 2, longestStreakWeeks: 4 });
  });

  it('continues across the New Year week boundary', () => {
    // Monday 2026-12-28 → Monday 2027-01-04 (the week of 1 January belongs to the December Monday)
    expect(computeStreaks(['2026-12-21', '2026-12-28', '2027-01-04'], '2027-01-04')).toEqual({
      currentStreakWeeks: 3,
      longestStreakWeeks: 3,
    });
  });

  it('accepts unsorted input with duplicates', () => {
    expect(computeStreaks(['2026-12-07', '2026-11-30', '2026-12-07', '2026-11-30'], '2026-12-07')).toEqual({
      currentStreakWeeks: 2,
      longestStreakWeeks: 2,
    });
  });
});
