import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  eachDay,
  formatDateKey,
  isoDayOfWeek,
  monthRange,
  parseDmy,
  schoolWeekNumber,
  startOfWeek,
  todayKey,
} from './dates';

describe('date keys', () => {
  it('computes Vietnamese weekdays and week start', () => {
    expect(isoDayOfWeek('2026-11-30')).toBe(1); // Thứ 2
    expect(isoDayOfWeek('2026-11-29')).toBe(7); // Chủ nhật
    expect(startOfWeek('2026-12-05')).toBe('2026-11-30');
    expect(startOfWeek('2026-11-29')).toBe('2026-11-23');
  });

  it('adds days across months and counts days', () => {
    expect(addDays('2026-11-30', 2)).toBe('2026-12-02');
    expect(daysBetween('2026-11-30', '2026-12-28')).toBe(28);
    expect(eachDay('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('parses and formats dd/mm/yyyy', () => {
    expect(parseDmy('3/12/2026')).toBe('2026-12-03');
    expect(parseDmy('31/02/2026')).toBeNull();
    expect(formatDateKey('2026-12-03')).toBe('03/12/2026');
  });

  it('gives month range and today in Vietnam time', () => {
    expect(monthRange(2027, 2)).toEqual({ from: '2027-02-01', to: '2027-02-28' });
    // 18:00 UTC ngày 29/11 = 01:00 ngày 30/11 giờ Việt Nam
    expect(todayKey(new Date('2026-11-29T18:00:00Z'))).toBe('2026-11-30');
  });
});

describe('schoolWeekNumber', () => {
  it('counts weeks from the first Monday of the school year', () => {
    expect(schoolWeekNumber('2026-09-05', '2026-09-07')).toBe(1);
    expect(schoolWeekNumber('2026-09-05', '2026-11-30')).toBe(13);
    expect(schoolWeekNumber('2026-09-05', '2026-12-06')).toBe(13);
    expect(schoolWeekNumber('2026-09-07', '2026-09-07')).toBe(1);
  });
});
