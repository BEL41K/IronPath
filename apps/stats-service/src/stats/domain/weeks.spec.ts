import { describe, expect, it } from '@jest/globals';
import { addDays, dayInZone, lastDays, lastWeeks, mondayOf } from './weeks';

describe('weeks', () => {
  it('finds the Monday of a week (weeks start on Monday)', () => {
    expect(mondayOf('2026-12-07')).toBe('2026-12-07'); // Monday
    expect(mondayOf('2026-12-13')).toBe('2026-12-07'); // Sunday
    expect(mondayOf('2026-12-09')).toBe('2026-12-07');
  });

  it('puts 1 January into the week that started in December', () => {
    expect(mondayOf('2027-01-01')).toBe('2026-12-28');
    expect(mondayOf('2027-01-03')).toBe('2026-12-28');
    expect(mondayOf('2027-01-04')).toBe('2027-01-04');
  });

  it('uses the local calendar day of APP_TZ', () => {
    // 21:30 UTC on 31 December is already 1 January in Moscow (UTC+3)
    const instant = new Date('2026-12-31T21:30:00Z');
    expect(dayInZone(instant, 'Europe/Moscow')).toBe('2027-01-01');
    expect(dayInZone(instant, 'UTC')).toBe('2026-12-31');
  });

  it('shifts days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('lists the last N days and weeks, oldest first', () => {
    expect(lastDays('2027-01-02', 3)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
    expect(lastWeeks('2027-01-04', 3)).toEqual(['2026-12-21', '2026-12-28', '2027-01-04']);
  });
});
