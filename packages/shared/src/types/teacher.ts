import type { DateKey } from '../constants/dates';
import type { SubjectBrief } from './school';

export type TeacherStatus = 'ACTIVE' | 'MATERNITY_LEAVE' | 'ON_LEAVE' | 'TRANSFERRED';
export const TEACHER_STATUS_LABELS: Record<TeacherStatus, string> = {
  ACTIVE: 'Đang công tác',
  MATERNITY_LEAVE: 'Nghỉ thai sản',
  ON_LEAVE: 'Tạm nghỉ',
  TRANSFERRED: 'Đã chuyển công tác',
};

/** Lớp giáo viên đang dạy (năm học hiện tại) */
export interface TeachingClass {
  id: string;
  name: string;
  grade: number;
  room: string | null;
  studentCount: number;
  subjects: SubjectBrief[];
  isHomeroom: boolean;
}

/** GET /teachers/me */
export interface TeacherProfile {
  id: string;
  code: string;
  fullName: string;
  title: string;
  gender: 'MALE' | 'FEMALE';
  dateOfBirth: DateKey | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  department: string;
  position: string | null;
  qualification: string | null;
  rank: string | null;
  joinedAt: DateKey | null;
  weeklyQuota: number;
  status: TeacherStatus;
  avatarColor: string;
  lastLoginAt: string | null;
  mainSubject: SubjectBrief | null;
  schoolYearName: string;
  classes: TeachingClass[];
}

export type GradeSheetStatus = 'NONE' | 'DRAFT' | 'SUBMITTED' | 'LOCKED';
export const GRADE_SHEET_STATUS_LABELS: Record<GradeSheetStatus, string> = {
  NONE: 'Chưa nhập',
  DRAFT: 'Đang nhập',
  SUBMITTED: 'Đã nộp',
  LOCKED: 'Đã khóa',
};

/** Tóm tắt một bảng điểm (lớp × môn × học kỳ) giáo viên phụ trách */
export interface TeachingSheetSummary {
  classId: string;
  className: string;
  subject: SubjectBrief;
  semesterId: string;
  status: GradeSheetStatus;
  regularColumns: number;
  studentCount: number;
  /** TB môn của lớp (tạm tính nếu chưa có CK) */
  average: number | null;
  /** Số học sinh đã đủ điểm TX */
  completeRegular: number;
  missingMidterm: number;
  missingFinal: number;
}

export interface GradeSheetRow {
  studentId: string;
  code: string;
  fullName: string;
  avatarColor: string;
  regular: (number | null)[];
  midterm: number | null;
  final: number | null;
}

/** GET /grade-sheets/view */
export interface GradeSheetView {
  classId: string;
  className: string;
  subject: SubjectBrief;
  semester: { id: string; name: string; schoolYearName: string };
  teacherName: string;
  status: GradeSheetStatus;
  regularColumns: number;
  lockedAt: string | null;
  updatedAt: string | null;
  rows: GradeSheetRow[];
}

/** GET /dashboard/teacher */
export interface TeacherDashboard {
  unreadReminders: number;
  lessonsThisWeek: number;
  weeklyQuota: number;
  proctorThisWeek: number;
  /** Số tiết đã dạy / tổng số tiết của học kỳ hiện tại */
  taught: number;
  semesterLessons: number;
  makeupLessons: number;
  pendingLeaveRequests: number;
  semesters: { id: string; name: string }[];
  classes: TeachingClass[];
}
