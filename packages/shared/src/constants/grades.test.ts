import { describe, expect, it } from 'vitest';
import {
  calcSubjectAverage,
  calcYearAverage,
  classifyAcademic,
  parseScore,
  roundScore,
} from './grades';
import { DEFAULT_PERIODS, addMinutes } from './periods';

describe('parseScore', () => {
  it('accepts dot and comma decimals', () => {
    expect(parseScore('8,5')).toEqual({ ok: true, value: 8.5 });
    expect(parseScore('8.25')).toEqual({ ok: true, value: 8.25 });
    expect(parseScore(10)).toEqual({ ok: true, value: 10 });
  });

  it('treats empty cells as no score', () => {
    expect(parseScore('')).toEqual({ ok: true, value: null });
    expect(parseScore('  ')).toEqual({ ok: true, value: null });
    expect(parseScore(null)).toEqual({ ok: true, value: null });
  });

  it('rejects out-of-range and malformed values', () => {
    expect(parseScore('11').ok).toBe(false);
    expect(parseScore('-1').ok).toBe(false);
    expect(parseScore('8.555').ok).toBe(false);
    expect(parseScore('abc').ok).toBe(false);
  });
});

describe('calcSubjectAverage', () => {
  it('uses (ΣTX + 2·GK + 3·CK) / (nTX + 5) when final exists', () => {
    const r = calcSubjectAverage({ regular: [8, 9, 7], midterm: 8, final: 9 });
    // (24 + 16 + 27) / 8 = 8.375
    expect(r).toEqual({ value: 8.375, provisional: false });
  });

  it('uses provisional formula without final', () => {
    const r = calcSubjectAverage({ regular: [8, null, 7], midterm: 9, final: null });
    // (15 + 18) / (2 + 2) = 8.25
    expect(r).toEqual({ value: 8.25, provisional: true });
  });

  it('returns null without midterm', () => {
    expect(calcSubjectAverage({ regular: [8], midterm: null, final: null })).toBeNull();
  });

  it('rounds to 1 decimal', () => {
    expect(roundScore(8.375)).toBe(8.4);
    expect(roundScore(8.25)).toBe(8.3);
  });
});

describe('periods', () => {
  it('has 9 default periods of 45 minutes', () => {
    expect(DEFAULT_PERIODS).toHaveLength(9);
    expect(DEFAULT_PERIODS[0]).toEqual({
      number: 1,
      start: '07:00',
      end: '07:45',
      session: 'MORNING',
    });
    expect(DEFAULT_PERIODS[5]?.session).toBe('AFTERNOON');
    expect(DEFAULT_PERIODS[8]?.end).toBe('16:50');
  });

  it('adds minutes across the hour', () => {
    expect(addMinutes('09:40', 45)).toBe('10:25');
  });
});

describe('classifyAcademic (Thông tư 22)', () => {
  it('rates GOOD / FAIR / PASS / FAIL', () => {
    expect(classifyAcademic([8, 8, 8, 8, 8, 8, 6.5, 7])).toBe('GOOD');
    expect(classifyAcademic([8, 8, 8, 8, 8, 8, 6.4])).toBe('FAIR');
    expect(classifyAcademic([6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 5])).toBe('FAIR');
    expect(classifyAcademic([6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 4])).toBe('PASS');
    expect(classifyAcademic([5, 5, 5, 5, 5, 5, 3.4])).toBe('FAIL');
  });

  it('downgrades when a remark subject failed', () => {
    expect(classifyAcademic([9, 9, 9, 9, 9, 9], ['FAIL'])).toBe('PASS');
    expect(classifyAcademic([9, 9, 9, 9, 9, 9], ['FAIL', 'FAIL'])).toBe('FAIL');
  });

  it('computes year average with HK2 weighted twice', () => {
    expect(calcYearAverage(6, 9)).toBe(8);
    expect(calcYearAverage(null, 7)).toBe(7);
  });
});
