/** Buổi học. Khớp với enum SessionOfDay trong Prisma. */
export const SESSIONS = ['MORNING', 'AFTERNOON', 'EVENING'] as const;
export type SessionOfDay = (typeof SESSIONS)[number];

export const SESSION_LABELS: Record<SessionOfDay, string> = {
  MORNING: 'Sáng',
  AFTERNOON: 'Chiều',
  EVENING: 'Tối',
};

export const PERIODS_PER_DAY = 9;
export const PERIOD_MINUTES = 45;

export interface PeriodTime {
  number: number;
  /** Giờ bắt đầu dạng HH:MM */
  start: string;
  /** Giờ kết thúc dạng HH:MM */
  end: string;
  session: SessionOfDay;
}

/** Cộng thêm số phút vào giờ dạng HH:MM, trả về HH:MM. */
export function addMinutes(time: string, minutes: number): string {
  const [h = 0, m = 0] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const DEFAULT_STARTS = [
  '07:00',
  '07:50',
  '08:40',
  '09:40',
  '10:30',
  '13:30',
  '14:20',
  '15:15',
  '16:05',
];

/**
 * Giờ tiết mặc định: 9 tiết/ngày, sáng tiết 1–5, chiều tiết 6–9, mỗi tiết 45 phút.
 * Quản trị sửa được giờ tiết (lưu trong bảng Period).
 */
export const DEFAULT_PERIODS: PeriodTime[] = DEFAULT_STARTS.map((start, i) => ({
  number: i + 1,
  start,
  end: addMinutes(start, PERIOD_MINUTES),
  session: i < 5 ? 'MORNING' : 'AFTERNOON',
}));

/** Tên các ngày trong tuần, chỉ số 1 = Thứ 2 ... 7 = Chủ nhật. */
export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
  7: 'Chủ nhật',
};

export const TIME_ZONE = 'Asia/Ho_Chi_Minh';
