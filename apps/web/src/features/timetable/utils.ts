import {
  LESSON_STATUS_LABELS,
  LESSON_TYPE_STYLES,
  type DateKey,
  type Lesson,
  type TimetableDay,
} from '@school/shared';

/** Tiết bị dời / hủy: vẫn hiện (mờ, gạch ngang) nhưng không tính là tiết học. */
export const isActiveLesson = (l: Lesson) => l.status !== 'MOVED' && l.status !== 'CANCELLED';

/** Đếm số tiết thực học */
export const countLessons = (lessons: Lesson[]) => lessons.filter(isActiveLesson).length;

/** Lớp CSS màu theo loại tiết: k-lt, k-prac, k-exam, k-flag */
export const lessonClass = (l: Lesson) => LESSON_TYPE_STYLES[l.lessonType].className;

export const lessonTitle = (l: Lesson) => l.subject?.name ?? l.activityName ?? 'Hoạt động';

export const statusLabel = (l: Lesson) => LESSON_STATUS_LABELS[l.status];

/** Hai tiết được gộp thành một thẻ nếu cùng lớp, cùng môn, cùng phòng, cùng trạng thái. */
const blockKey = (l: Lesson) =>
  [
    l.classId,
    l.subject?.id,
    l.room,
    l.status,
    l.exam?.id,
    l.note,
    l.activityName,
    l.teacherName,
  ].join('|');

export interface LessonBlock {
  first: Lesson;
  last: Lesson;
  lessons: Lesson[];
}

/**
 * Gộp các tiết liền nhau giống nhau thành một khối: "Tiết: 1 - 2".
 * `lessons` phải là các tiết của CÙNG một ngày và một buổi.
 */
export function mergeLessons(lessons: Lesson[]): LessonBlock[] {
  const sorted = [...lessons].sort(
    (a, b) => a.periodNumber - b.periodNumber || a.className.localeCompare(b.className),
  );
  const out: LessonBlock[] = [];
  for (const l of sorted) {
    const prev = out.at(-1);
    if (
      prev &&
      prev.last.periodNumber + 1 === l.periodNumber &&
      blockKey(prev.last) === blockKey(l)
    ) {
      prev.last = l;
      prev.lessons.push(l);
    } else {
      out.push({ first: l, last: l, lessons: [l] });
    }
  }
  return out;
}

/** Nhóm tiết theo ngày: "yyyy-mm-dd" → các tiết */
export function lessonsByDate(lessons: Lesson[]): Map<DateKey, Lesson[]> {
  const m = new Map<DateKey, Lesson[]>();
  for (const l of lessons) m.set(l.date, [...(m.get(l.date) ?? []), l]);
  return m;
}

/** Phân loại ngày cho lịch tháng: học / thi / nghỉ lễ / không học */
export type DayKind = 'hoc' | 'thi' | 'nghi' | 'off';

export function dayKind(day: TimetableDay, lessons: Lesson[]): DayKind {
  if (day.holiday) return 'nghi';
  if (day.off) return 'off';
  const active = lessons.filter(isActiveLesson);
  if (day.exams.length || active.some((l) => l.exam)) return 'thi';
  return active.length ? 'hoc' : 'off';
}

export const OFF_LABELS: Record<NonNullable<TimetableDay['off']>, string> = {
  SUNDAY: 'Chủ nhật',
  OUT_OF_YEAR: 'Ngoài năm học',
  BREAK: 'Nghỉ giữa kỳ',
};
