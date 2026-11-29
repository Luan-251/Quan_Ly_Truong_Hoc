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
