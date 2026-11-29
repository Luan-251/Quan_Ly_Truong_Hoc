import { formatDate, formatDateTime, formatMoney, initials, parseDate } from './format';

describe('format helpers', () => {
  it('formats dates as dd/mm/yyyy in Asia/Ho_Chi_Minh', () => {
    // 17:30 UTC ngày 29/11 = 00:30 ngày 30/11 giờ Việt Nam
    expect(formatDate('2026-11-29T17:30:00Z')).toBe('30/11/2026');
    expect(formatDateTime('2026-11-29T17:30:00Z')).toBe('30/11/2026 00:30');
    expect(formatDate(null)).toBe('—');
  });

  it('parses typed dd/mm/yyyy and rejects impossible dates', () => {
    expect(parseDate('05/09/2026')?.toISOString()).toBe('2026-09-05T00:00:00.000Z');
    expect(parseDate('5/9/2026')).not.toBeNull();
    expect(parseDate('31/02/2026')).toBeNull();
    expect(parseDate('2026-09-05')).toBeNull();
  });

  it('formats money and initials', () => {
    expect(formatMoney(884520)).toMatch(/^884[.\s]520 đ$/);
    expect(initials('Nguyễn Minh Anh')).toBe('MA');
    expect(initials('Phúc')).toBe('P');
  });
});
