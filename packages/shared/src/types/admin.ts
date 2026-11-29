import type { DateKey } from '../constants/dates';
import type { LessonStatus } from '../constants/lessons';
import type { ProfileUpdateRequestItem } from './student';

/** Một dòng nhật ký hoạt động */
export interface AuditLogItem {
  id: string;
  createdAt: string;
  username: string | null;
  fullName: string | null;
  action: string;
  /** Mô tả dễ đọc, VD "Sửa TKB" */
  label: string;
  /** Nhóm: auth | data | tkb | namhoc | tb | other */
  category: string;
  entity: string | null;
  entityId: string | null;
  detail: string | null;
  ip: string | null;
}

/** GET /dashboard/admin */
export interface AdminDashboard {
  today: DateKey;
  schoolWeek: number;
  semesterName: string | null;
  students: number;
  classes: number;
  teachers: number;
  departments: number;
  lessonsThisWeek: number;
  adjustedLessons: number;
  /** Tỷ lệ chuyên cần 7 ngày gần nhất (0–1) */
  attendanceRate: number;
  attendanceByGrade: { grade: number; rate: number }[];
  overrides: {
    id: string;
    className: string;
    date: DateKey;
    periodNumber: number;
    status: LessonStatus;
    subjectName: string | null;
    note: string | null;
  }[];
  pendingUpdates: ProfileUpdateRequestItem[];
  pendingFees: number;
  recentLogs: AuditLogItem[];
}

/** Lớp (năm học hiện tại) */
export interface ClassBrief {
  id: string;
  name: string;
  grade: number;
  room: string | null;
  combination: string | null;
  homeroomTeacherId: string | null;
  homeroomTeacher: string | null;
  studentCount: number;
  femaleCount: number;
}

export type StudentStatus = 'STUDYING' | 'RESERVED' | 'TRANSFERRED_IN' | 'TRANSFERRED_OUT';

/** Một dòng hồ sơ học sinh (quản trị) */
export interface AdminStudentRow {
  id: string;
  userId: string;
  code: string;
  fullName: string;
  gender: 'MALE' | 'FEMALE';
  dateOfBirth: DateKey;
  classId: string;
  className: string;
  parentName: string | null;
  parentPhone: string | null;
  address: string | null;
  placeOfBirth: string | null;
  ethnicity: string | null;
  previousSchool: string | null;
  status: StudentStatus;
  avatarColor: string;
  isActive: boolean;
}

/** Kết quả tạo tài khoản: mật khẩu tạm chỉ hiện MỘT lần */
export interface CreatedAccount {
  username: string;
  temporaryPassword: string;
}

/** Một dòng giáo viên (quản trị) */
export interface AdminTeacherRow {
  id: string;
  userId: string;
  code: string;
  fullName: string;
  title: string;
  gender: 'MALE' | 'FEMALE';
  department: string;
  mainSubject: { id: string; name: string } | null;
  weeklyQuota: number;
  /** Số tiết/tuần theo TKB học kỳ hiện tại */
  weeklyLessons: number;
  status: 'ACTIVE' | 'MATERNITY_LEAVE' | 'ON_LEAVE' | 'TRANSFERRED';
  position: string | null;
  qualification: string | null;
  rank: string | null;
  email: string | null;
  phone: string | null;
  avatarColor: string;
  homeroomClass: { id: string; name: string } | null;
  classes: { id: string; name: string; subjects: string[] }[];
}

export interface SubjectRow {
  id: string;
  code: string;
  name: string;
  shortName: string;
  color: string;
  weeklyPeriods: number;
  isScored: boolean;
  defaultLesson: 'FLAG_CEREMONY' | 'THEORY' | 'PRACTICE' | 'EXAM' | 'HOLIDAY';
  sortOrder: number;
}

/** GET /classes/:id */
export interface ClassDetail extends ClassBrief {
  assignments: {
    subjectId: string;
    subjectName: string;
    teacherId: string | null;
    teacherName: string | null;
  }[];
  /** TB tạm tính của lớp học kỳ hiện tại */
  average: number | null;
}

export interface CourseItem {
  id: string;
  name: string;
  description: string | null;
  startDate: DateKey;
  endDate: DateKey;
  studentCount: number;
}

/** Kết quả xem trước / áp dụng điều chỉnh lịch */
export interface AdjustmentPreview {
  errors: string[];
  warnings: string[];
  title: string;
  classNames: string[];
  classCount: number;
  lessonCount: number;
  studentCount: number;
  sampleClass: string | null;
  /** Bảng trước → sau của lớp mẫu */
  rows: {
    periodNumber: number;
    beforeTime: string;
    before: string | null;
    afterTime: string;
    after: string | null;
    status: 'CANCELLED' | 'MAKEUP' | 'SHORTENED' | 'ACTIVITY' | 'MOVED' | null;
  }[];
}

export interface AdjustmentItem {
  id: string;
  date: DateKey;
  title: string;
  scopeLabel: string;
  periodLabel: string;
  reason: string;
  responsible: string;
  lessonCount: number;
  createdAt: string;
}

export interface AdminExamRow {
  id: string;
  semesterName: string;
  subjectId: string;
  subjectName: string;
  classId: string | null;
  className: string | null;
  grade: number | null;
  kind: 'QUIZ' | 'MIDTERM' | 'FINAL';
  title: string;
  date: DateKey;
  startTime: string;
  durationMinutes: number;
  room: string | null;
  proctors: { teacherId: string; name: string }[];
}
