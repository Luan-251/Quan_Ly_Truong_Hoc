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
