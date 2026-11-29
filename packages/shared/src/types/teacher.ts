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

/** Kết quả "Kiểm tra trước khi nhập" file Excel bảng điểm */
export interface GradeImportPreview {
  /** Số dòng học sinh đọc được trong file */
  totalRows: number;
  /** Số học sinh khớp Mã HS với lớp */
  matched: number;
  /** Số ô điểm sẽ thay đổi */
  changeCount: number;
  /** Lỗi theo từng ô, VD { cell: "D5", column: "TX1", message: "11 nằm ngoài thang 0–10" } */
  errors: { cell: string; column: string; message: string }[];
  /** Mã không thuộc lớp */
  unknownCodes: { row: number; code: string }[];
  /** Mã xuất hiện nhiều lần */
  duplicateCodes: { code: string; rows: number[] }[];
  /** Học sinh của lớp không có trong file */
  missingStudents: { code: string; fullName: string }[];
  changes: {
    studentId: string;
    code: string;
    fullName: string;
    items: { column: string; from: number | null; to: number | null }[];
  }[];
  /** true nếu không có điểm nào để nhập (ô lỗi, mã sai được bỏ qua) */
  blocked: boolean;
  /** Đã ghi vào CSDL (khi gọi xác nhận) */
  applied: boolean;
}

/** GET /attendance/class — điểm danh một lớp theo ngày + tiết */
export interface ClassAttendance {
  classId: string;
  className: string;
  date: DateKey;
  periodNumber: number;
  isHomeroom: boolean;
  /** Lần lưu gần nhất (null = chưa điểm danh) */
  savedAt: string | null;
  students: {
    studentId: string;
    code: string;
    fullName: string;
    avatarColor: string;
    status: 'PRESENT' | 'EXCUSED' | 'UNEXCUSED' | 'LATE';
    note: string;
  }[];
}

/** GET /homeroom — lớp chủ nhiệm */
export interface HomeroomInfo {
  classId: string;
  className: string;
  room: string | null;
  combination: string | null;
  semester: { id: string; name: string } | null;
  students: {
    studentId: string;
    userId: string;
    code: string;
    fullName: string;
    avatarColor: string;
    gender: 'MALE' | 'FEMALE';
    dateOfBirth: DateKey;
    parentName: string | null;
    parentPhone: string | null;
    status: 'STUDYING' | 'RESERVED' | 'TRANSFERRED_IN' | 'TRANSFERRED_OUT';
    /** ĐTB các môn học kỳ hiện tại (tạm tính) */
    average: number | null;
    excused: number;
    unexcused: number;
    conduct: 'GOOD' | 'FAIR' | 'PASS' | 'FAIL' | null;
  }[];
  leaveRequests: import('./student').LeaveRequestItem[];
}

/** GET /exams/proctoring — một buổi coi thi của giáo viên */
export interface ProctorItem {
  id: string;
  examId: string;
  date: DateKey;
  startTime: string;
  durationMinutes: number;
  title: string;
  subjectName: string;
  /** "Khối 11" hoặc "Lớp 11A3" */
  scope: string;
  room: string | null;
  done: boolean;
}

/** GET /reminders/sent */
export interface SentReminder {
  id: string;
  title: string;
  body: string;
  type: 'EXAM' | 'HOMEWORK' | 'NOTICE';
  target: string;
  createdAt: string;
  recipients: number;
  read: number;
}
