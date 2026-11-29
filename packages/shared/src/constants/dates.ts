import { TIME_ZONE } from './periods';

/*
 * Tiện ích NGÀY (không có giờ) dùng chung web + api.
 *
 * Quy ước: một ngày lịch được biểu diễn bằng chuỗi "yyyy-mm-dd" (gọi là DateKey).
 * Cột @db.Date trong PostgreSQL được Prisma trả về dạng Date lúc 00:00 UTC,
 * nên chuyển qua lại bằng các phần UTC (getUTC...) để không bị lệch múi giờ.
 */
export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

/** Date (00:00 UTC) → "yyyy-mm-dd" */
export function toDateKey(d: Date): DateKey {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "yyyy-mm-dd" → Date (00:00 UTC) */
export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

/** Kiểm tra chuỗi "yyyy-mm-dd" có phải ngày có thật không. */
export function isDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  return toDateKey(fromDateKey(key)) === key;
}

/** Cộng/trừ số ngày. */
export function addDays(key: DateKey, days: number): DateKey {
  const d = fromDateKey(key);
  d.setUTCDate(d.getUTCDate() + days);
  return toDateKey(d);
}

/** Thứ trong tuần theo kiểu Việt Nam: 1 = Thứ 2 ... 7 = Chủ nhật. */
export function isoDayOfWeek(key: DateKey): number {
  const js = fromDateKey(key).getUTCDay(); // 0 = Chủ nhật
  return js === 0 ? 7 : js;
}

/** Ngày Thứ 2 của tuần chứa ngày đã cho. */
export function startOfWeek(key: DateKey): DateKey {
  return addDays(key, 1 - isoDayOfWeek(key));
}

/** Số ngày từ a đến b (b - a). */
export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((fromDateKey(b).getTime() - fromDateKey(a).getTime()) / 86_400_000);
}

/** Ngày hôm nay theo giờ Việt Nam (Asia/Ho_Chi_Minh). */
export function todayKey(now: Date = new Date(), timeZone: string = TIME_ZONE): DateKey {
  // en-CA cho ra dạng yyyy-mm-dd
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** "yyyy-mm-dd" → "dd/mm/yyyy" */
export function formatDateKey(key: DateKey): string {
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

/** "dd/mm/yyyy" (cho phép 1 chữ số) → "yyyy-mm-dd"; sai định dạng hoặc ngày không có thật → null. */
export function parseDmy(text: string): DateKey | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const key = `${m[3]}-${pad(Number(m[2]))}-${pad(Number(m[1]))}`;
  return isDateKey(key) ? key : null;
}

/** Ngày đầu và cuối của một tháng (month: 1–12). */
export function monthRange(year: number, month: number): { from: DateKey; to: DateKey } {
  const from = `${year}-${pad(month)}-01`;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { from, to: `${year}-${pad(month)}-${pad(last)}` };
}

/** Danh sách ngày từ from đến to (gồm cả 2 đầu). */
export function eachDay(from: DateKey, to: DateKey): DateKey[] {
  const out: DateKey[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}

/** "HH:MM" → số phút từ 00:00 */
export function timeToMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Số thứ tự tuần học trong năm học. Tuần 1 bắt đầu từ Thứ 2 đầu tiên của năm học
 * (năm học khai giảng Thứ 7 05/09/2026 → tuần 1 bắt đầu Thứ 2 07/09/2026).
 */
export function schoolWeekNumber(yearStart: DateKey, date: DateKey): number {
  const firstMonday = startOfWeek(addDays(yearStart, 6));
  return Math.floor(daysBetween(firstMonday, startOfWeek(date)) / 7) + 1;
}

/** Tổng số tuần học của năm học theo khung kế hoạch (35 tuần). */
export const SCHOOL_WEEKS_PER_YEAR = 35;
