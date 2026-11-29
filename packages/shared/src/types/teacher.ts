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
