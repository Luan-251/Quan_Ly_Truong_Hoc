import type { DateKey } from '../constants/dates';
import type { Rating } from '../constants/grades';
import type { LessonStatus, LessonType } from '../constants/lessons';
import type { SessionOfDay } from '../constants/periods';

/*
 * Kiểu dữ liệu API trả về cho các trang Học sinh / Giáo viên / Quản trị.
 * Ngày luôn là chuỗi "yyyy-mm-dd" (DateKey); thời điểm là chuỗi ISO.
 */

export interface SemesterInfo {
  id: string;
  name: string;
  order: number;
  startDate: DateKey;
  endDate: DateKey;
}

export interface PeriodInfo {
  number: number;
  startTime: string;
  endTime: string;
  session: SessionOfDay;
}

export interface HolidayInfo {
  id: string;
  name: string;
  startDate: DateKey;
  endDate: DateKey;
  type: 'HOLIDAY' | 'EVENT';
  scope: string;
}

/** GET /school-years/current */
export interface SchoolYearInfo {
  id: string;
  name: string;
  startDate: DateKey;
  endDate: DateKey;
  semesters: SemesterInfo[];
  periods: PeriodInfo[];
  holidays: HolidayInfo[];
}

/** Học kỳ có thể chọn để xem điểm (gồm cả năm học trước) */
export interface SemesterOption {
  /** id học kỳ, hoặc "year:<schoolYearId>" cho cả năm */
  key: string;
  label: string;
  schoolYearName: string;
  className: string;
  isCurrent: boolean;
  kind: 'SEMESTER' | 'YEAR';
}

export interface SubjectBrief {
  id: string;
  code: string;
  name: string;
  shortName: string;
  color: string;
}

/** Một tiết học cụ thể vào một ngày (đã áp dụng đổi tiết, dạy bù, thi, ...) */
export interface Lesson {
  date: DateKey;
  periodNumber: number;
  startTime: string;
  endTime: string;
  classId: string;
  className: string;
  subject: SubjectBrief | null;
  teacherName: string | null;
  room: string | null;
  lessonType: LessonType;
  status: LessonStatus;
  note: string | null;
  /** Tên hoạt động (khi status = ACTIVITY) */
  activityName: string | null;
  exam: { id: string; title: string; kind: 'QUIZ' | 'MIDTERM' | 'FINAL' } | null;
}

export type DayOffReason = 'SUNDAY' | 'OUT_OF_YEAR' | 'BREAK' | null;

export interface TimetableDay {
  date: DateKey;
  /** Nghỉ lễ (cả ngày không học) */
  holiday: { name: string } | null;
  /** Sự kiện (vẫn có thể học) */
  event: { name: string } | null;
  off: DayOffReason;
  semesterName: string | null;
  /** Các điều chỉnh lịch theo ngày áp dụng cho ngày này */
  adjustments: { id: string; title: string; reason: string }[];
  exams: {
    id: string;
    title: string;
    subjectName: string;
    startTime: string;
    room: string | null;
  }[];
}

/** GET /timetable/... */
export interface TimetableRange {
  from: DateKey;
  to: DateKey;
  periods: PeriodInfo[];
  days: TimetableDay[];
  lessons: Lesson[];
}

export interface RatingBrief {
  rating: Rating | null;
  label: string;
}

/** GET /students/me */
export interface StudentProfile {
  id: string;
  code: string;
  fullName: string;
  gender: 'MALE' | 'FEMALE';
  dateOfBirth: DateKey;
  placeOfBirth: string | null;
  ethnicity: string | null;
  address: string | null;
  previousSchool: string | null;
  status: 'STUDYING' | 'RESERVED' | 'TRANSFERRED_IN' | 'TRANSFERRED_OUT';
  parentName: string | null;
  parentPhone: string | null;
  email: string | null;
  avatarColor: string;
  lastLoginAt: string | null;
  class: {
    id: string;
    name: string;
    grade: number;
    room: string | null;
    combination: string | null;
    homeroomTeacher: string | null;
  };
  schoolYearName: string;
  /** Niên khóa, VD "2025 – 2028" */
  cohort: string;
  /** Lịch sử các lớp đã học (năm trước) */
  history: {
    schoolYearName: string;
    className: string;
    academic: string | null;
    conduct: string | null;
  }[];
}

export const STUDENT_STATUS_LABELS: Record<StudentProfile['status'], string> = {
  STUDYING: 'Đang học',
  RESERVED: 'Bảo lưu',
  TRANSFERRED_IN: 'Chuyển đến',
  TRANSFERRED_OUT: 'Chuyển đi',
};

/** Điểm một môn trong một học kỳ */
export interface SubjectGradeRow {
  subject: SubjectBrief;
  teacherName: string | null;
  /** Điểm TX theo từng cột (null = chưa có) */
  regular: (number | null)[];
  midterm: number | null;
  final: number | null;
  /** TB môn (chưa làm tròn); null nếu chưa đủ điểm */
  average: number | null;
  provisional: boolean;
}

/** Điểm một môn cả năm */
export interface SubjectYearRow {
  subject: SubjectBrief;
  hk1: number | null;
  hk2: number | null;
  year: number | null;
}

/** GET /grades/me?semester=... */
export interface GradeReport {
  option: SemesterOption;
  className: string;
  /** Học kỳ đang diễn ra, TB tạm tính (chưa có điểm cuối kỳ) */
  provisional: boolean;
  average: number | null;
  academic: Rating | null;
  conduct: Rating | null;
  /** Xếp thứ trong lớp (null khi đang tạm tính) */
  rank: { position: number; total: number } | null;
  homeroomComment: { teacherName: string | null; text: string } | null;
  /** Môn đánh giá bằng nhận xét: tên môn → Đạt / Chưa đạt */
  remarks: { subjectName: string; result: 'PASS' | 'FAIL' }[];
  semesterRows: SubjectGradeRow[];
  yearRows: SubjectYearRow[];
  /** Ngày kết thúc học kỳ (khi đang tạm tính) */
  officialAfter: DateKey | null;
}
