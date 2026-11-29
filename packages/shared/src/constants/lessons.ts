/**
 * Loại tiết học và màu hiển thị (dùng chung web + app).
 * Giá trị key khớp với enum LessonType trong Prisma.
 */
export const LESSON_TYPES = ['FLAG_CEREMONY', 'THEORY', 'PRACTICE', 'EXAM', 'HOLIDAY'] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

export interface LessonTypeStyle {
  label: string;
  /** Lớp CSS dùng ở frontend (định nghĩa trong apps/web/src/styles). */
  className: string;
  description: string;
}

export const LESSON_TYPE_STYLES: Record<LessonType, LessonTypeStyle> = {
  FLAG_CEREMONY: {
    label: 'Chào cờ',
    className: 'k-flag',
    description: 'Nền đỏ, ngôi sao vàng ở giữa',
  },
  THEORY: {
    label: 'Lý thuyết',
    className: 'k-lt',
    description: 'Nền trắng nhạt, chữ đen, viền đen',
  },
  PRACTICE: {
    label: 'Thực hành',
    className: 'k-prac',
    description: 'Phòng máy, lab, GDTC, GDQP: nền xanh lá tươi, chữ đen',
  },
  EXAM: {
    label: 'Kiểm tra / thi',
    className: 'k-exam',
    description: 'Nền vàng nhạt trong suốt, chữ đen',
  },
  HOLIDAY: { label: 'Nghỉ lễ', className: 'k-hol', description: 'Sọc đỏ' },
};

/** Trạng thái một tiết học. Khớp với enum LessonStatus trong Prisma. */
export const LESSON_STATUSES = [
  'NORMAL',
  'SWAPPED',
  'MAKEUP',
  'MOVED',
  'CANCELLED',
  'SHORTENED',
  'ACTIVITY',
] as const;
export type LessonStatus = (typeof LESSON_STATUSES)[number];

export const LESSON_STATUS_LABELS: Record<LessonStatus, string> = {
  NORMAL: 'Bình thường',
  SWAPPED: 'Đổi tiết',
  MAKEUP: 'Dạy bù',
  MOVED: 'Đã dời',
  CANCELLED: 'Đã hủy',
  SHORTENED: 'Rút ngắn',
  ACTIVITY: 'Hoạt động',
};
