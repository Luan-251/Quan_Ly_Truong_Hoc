import type { DateKey } from '../constants/dates';
import type { SessionOfDay } from '../constants/periods';
import type { Role } from '../constants/roles';
import type { SubjectBrief } from './school';

/*
 * Kiểu dữ liệu các trang chức năng (học sinh, dùng lại cho giáo viên).
 */

export type ReminderType = 'EXAM' | 'HOMEWORK' | 'NOTICE';
export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  EXAM: 'Thi – kiểm tra',
  HOMEWORK: 'Bài tập',
  NOTICE: 'Nhà trường',
};

export interface ReminderItem {
  id: string;
  title: string;
  body: string;
  type: ReminderType;
  senderName: string;
  createdAt: string;
  readAt: string | null;
}

export type ExamKind = 'QUIZ' | 'MIDTERM' | 'FINAL';

export interface ExamItem {
  id: string;
  date: DateKey;
  startTime: string;
  durationMinutes: number;
  subject: SubjectBrief;
  title: string;
  kind: ExamKind;
  room: string | null;
  /** Số báo danh */
  candidateNumber: string | null;
  /** Điểm (khi đã có) */
  score: number | null;
  /** Đã thi (ngày thi trước hôm nay) */
  done: boolean;
}

export type AttendanceStatus = 'PRESENT' | 'EXCUSED' | 'UNEXCUSED' | 'LATE';
export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: 'Có mặt',
  EXCUSED: 'Vắng có phép',
  UNEXCUSED: 'Vắng không phép',
  LATE: 'Đi muộn',
};

export interface AttendanceRecord {
  id: string;
  date: DateKey;
  /** 0 = cả ngày */
  periodNumber: number;
  status: AttendanceStatus;
  note: string | null;
}

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

export interface LeaveRequestItem {
  id: string;
  studentId: string;
  studentName: string;
  fromDate: DateKey;
  toDate: DateKey;
  session: SessionOfDay | null;
  reason: string;
  submittedBy: string | null;
  status: RequestStatus;
  reviewNote: string | null;
  createdAt: string;
}

/** GET /attendance/me */
export interface MyAttendance {
  /** Số buổi học đã qua trong năm (để tính tỷ lệ) */
  schoolDays: number;
  presentRate: number;
  excused: number;
  unexcused: number;
  late: number;
  records: AttendanceRecord[];
  leaveRequests: LeaveRequestItem[];
  homeroomTeacher: string | null;
}

export type FeeStatus = 'UNPAID' | 'PAID' | 'PENDING' | 'OVERDUE' | 'EXEMPT';
export const FEE_STATUS_LABELS: Record<FeeStatus, string> = {
  UNPAID: 'Chưa nộp',
  PAID: 'Đã nộp',
  PENDING: 'Chờ đối soát',
  OVERDUE: 'Quá hạn',
  EXEMPT: 'Miễn',
};

export interface FeeItem {
  id: string;
  name: string;
  amount: number;
  dueDate: DateKey | null;
  status: FeeStatus;
  paidAt: string | null;
  method: string | null;
  note: string | null;
}

/** GET /fees/me */
export interface MyFees {
  schoolYears: { id: string; name: string }[];
  schoolYearId: string;
  items: FeeItem[];
  /** Thông tin chuyển khoản (mẫu) */
  bank: { bankName: string; accountNumber: string; accountName: string; transferPrefix: string };
}

export interface Contact {
  userId: string;
  name: string;
  /** VD "GVCN 11A3", "Giáo viên Toán", "Phụ huynh 11A3" */
  role: string;
  avatarColor: string;
}

export interface MessageItem {
  id: string;
  body: string;
  mine: boolean;
  createdAt: string;
  readAt: string | null;
}

export interface ThreadSummary {
  contact: Contact;
  lastMessage: MessageItem;
  unread: number;
}

export interface SurveyQuestion {
  id: string;
  text: string;
  type: 'single' | 'multi' | 'text' | 'rating';
  options?: string[];
}

export interface SurveyItem {
  id: string;
  title: string;
  description: string | null;
  creatorName: string;
  endsAt: string;
  questions: SurveyQuestion[];
  isAnonymous: boolean;
  /** Đã gửi câu trả lời */
  answered: boolean;
  /** Đã hết hạn */
  closed: boolean;
  audience: Role | null;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  isPinned: boolean;
  publishedAt: string;
}

/** GET /dashboard/student */
export interface StudentDashboard {
  unreadReminders: number;
  lessonsThisWeek: number;
  examsThisWeek: number;
  schoolWeek: number;
  totalWeeks: number;
  semester: { name: string; week: number; totalWeeks: number } | null;
  attendanceRate: number;
  excusedSessions: number;
  subjects: {
    subject: SubjectBrief;
    className: string;
    teacherName: string | null;
    weeklyPeriods: number;
  }[];
}

export interface ProfileUpdateRequestItem {
  id: string;
  userId: string;
  userName: string;
  username: string;
  field: string;
  value: string;
  status: RequestStatus;
  createdAt: string;
}
