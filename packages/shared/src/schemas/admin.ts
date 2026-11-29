import { z } from 'zod';
import { isDateKey } from '../constants/dates';
import './zod-vi';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

/** Thêm / sửa hồ sơ học sinh (quản trị) */
export const studentInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Cần nhập họ và tên').max(100),
  gender: z.enum(['MALE', 'FEMALE']),
  dateOfBirth: z.string().refine(isDateKey, { message: 'Ngày sinh không hợp lệ (dd/mm/yyyy)' }),
  classId: z.string().min(1, 'Chọn lớp'),
  parentName: optionalText(100),
  parentPhone: optionalText(20).refine((v) => !v || /^[0-9 +().-]{8,20}$/.test(v), {
    message: 'Số điện thoại không hợp lệ',
  }),
  address: optionalText(200),
  placeOfBirth: optionalText(100),
  ethnicity: optionalText(50),
  previousSchool: optionalText(100),
  status: z.enum(['STUDYING', 'RESERVED', 'TRANSFERRED_IN', 'TRANSFERRED_OUT']).default('STUDYING'),
});
export type StudentInput = z.infer<typeof studentInputSchema>;

/** Thêm / sửa giáo viên (quản trị) */
export const teacherInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Cần nhập họ và tên').max(100),
  gender: z.enum(['MALE', 'FEMALE']),
  department: z.string().trim().min(2, 'Cần nhập tổ chuyên môn').max(100),
  mainSubjectId: z.string().nullable().optional(),
  weeklyQuota: z.coerce.number().int().min(0).max(40),
  status: z.enum(['ACTIVE', 'MATERNITY_LEAVE', 'ON_LEAVE', 'TRANSFERRED']),
  position: optionalText(100),
  qualification: optionalText(200),
  rank: optionalText(100),
  email: optionalText(120).refine((v) => !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), {
    message: 'Email không hợp lệ',
  }),
  phone: optionalText(20),
  /** Lớp chủ nhiệm (null = không chủ nhiệm) */
  homeroomClassId: z.string().nullable().optional(),
});
export type TeacherInput = z.infer<typeof teacherInputSchema>;

/** Phân công: giáo viên dạy môn `subjectId` ở các lớp `classIds` */
export const assignmentInputSchema = z.object({
  subjectId: z.string().min(1, 'Chọn môn'),
  classIds: z.array(z.string().min(1)).max(40),
});
export type AssignmentInput = z.infer<typeof assignmentInputSchema>;

/** Sửa thông tin lớp */
export const classUpdateSchema = z.object({
  room: optionalText(50),
  combination: optionalText(100),
  homeroomTeacherId: z.string().nullable().optional(),
});
export type ClassUpdateInput = z.infer<typeof classUpdateSchema>;

/** Sửa môn học */
export const subjectUpdateSchema = z.object({
  name: z.string().trim().min(2).max(60),
  shortName: z.string().trim().min(1).max(20),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Màu dạng #rrggbb'),
  weeklyPeriods: z.coerce.number().int().min(0).max(10),
  isScored: z.boolean(),
  defaultLesson: z.enum(['FLAG_CEREMONY', 'THEORY', 'PRACTICE', 'EXAM', 'HOLIDAY']),
});
export type SubjectUpdateInput = z.infer<typeof subjectUpdateSchema>;

const dateKeyStr = z.string().refine(isDateKey, { message: 'Ngày không hợp lệ' });

/** Sửa một tiết vào một ngày cụ thể (đổi tiết, dạy bù, dời, hủy...) */
export const lessonEditSchema = z.object({
  classId: z.string().min(1),
  date: dateKeyStr,
  periodNumber: z.number().int().min(1).max(9),
  status: z.enum(['NORMAL', 'SWAPPED', 'MAKEUP', 'MOVED', 'CANCELLED', 'SHORTENED', 'ACTIVITY']),
  subjectId: z.string().nullable().optional(),
  room: z.string().trim().max(50).nullable().optional(),
  note: z.string().trim().max(300).nullable().optional(),
  /** Dời sang ngày / tiết khác (cùng tuần) */
  moveToDate: dateKeyStr.optional(),
  moveToPeriod: z.number().int().min(1).max(9).optional(),
  /** Áp dụng cho N tuần liên tiếp (1 = chỉ tuần này), tối đa đến hết học kỳ */
  weeks: z.number().int().min(1).max(25).default(1),
  /** Gửi nhắc nhở cho học sinh lớp + giáo viên */
  notify: z.boolean().default(true),
});
export type LessonEditInput = z.infer<typeof lessonEditSchema>;

export const lessonResetSchema = z.object({
  classId: z.string().min(1),
  date: dateKeyStr,
  periodNumber: z.number().int().min(1).max(9),
  weeks: z.number().int().min(1).max(25).default(1),
});
export type LessonResetInput = z.infer<typeof lessonResetSchema>;

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ dạng HH:MM');

export const semesterUpdateSchema = z
  .object({ startDate: dateKeyStr, endDate: dateKeyStr })
  .refine((v) => v.startDate < v.endDate, {
    path: ['endDate'],
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
  });
export type SemesterUpdateInput = z.infer<typeof semesterUpdateSchema>;

/** Giờ bắt đầu 9 tiết; mỗi tiết `minutes` phút */
export const periodsUpdateSchema = z.object({
  minutes: z.number().int().min(30).max(60).default(45),
  starts: z.array(hhmm).length(9),
});
export type PeriodsUpdateInput = z.infer<typeof periodsUpdateSchema>;

export const holidayInputSchema = z
  .object({
    name: z.string().trim().min(3, 'Cần nhập tên').max(150),
    startDate: dateKeyStr,
    endDate: dateKeyStr,
    type: z.enum(['HOLIDAY', 'EVENT']),
    scope: z.string().trim().min(2).max(50).default('Toàn trường'),
  })
  .refine((v) => v.startDate <= v.endDate, {
    path: ['endDate'],
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
  });
export type HolidayInput = z.infer<typeof holidayInputSchema>;

export const courseInputSchema = z
  .object({
    name: z.string().trim().min(3).max(100),
    description: optionalText(200),
    startDate: dateKeyStr,
    endDate: dateKeyStr,
  })
  .refine((v) => v.startDate < v.endDate, {
    path: ['endDate'],
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
  });
export type CourseInput = z.infer<typeof courseInputSchema>;

/** Điều chỉnh lịch theo ngày (quản trị) — PROMPT mục 7 */
export const adjustmentInputSchema = z
  .object({
    date: dateKeyStr,
    scope: z.enum(['SCHOOL', 'GRADE', 'CLASS']),
    scopeGrade: z.number().int().min(10).max(12).optional(),
    scopeClassId: z.string().optional(),
    fromPeriod: z.number().int().min(1).max(9),
    toPeriod: z.number().int().min(1).max(9),
    type: z.enum(['DAY_OFF', 'SHORTEN', 'MAKEUP', 'ACTIVITY', 'RESCHEDULE']),
    /** Rút ngắn: số phút mỗi tiết */
    shortenMinutes: z.number().int().min(15).max(44).optional(),
    /** Dạy bù theo TKB của thứ nào (1 = Thứ 2 ... 6 = Thứ 7) */
    sourceDayOfWeek: z.number().int().min(1).max(6).optional(),
    activityName: z.string().trim().max(150).optional(),
    /** Dời giờ: số phút (âm = sớm hơn) */
    shiftMinutes: z.number().int().min(-180).max(180).optional(),
    reason: z.string().trim().max(300).default(''),
    responsible: z.string().trim().max(100).default(''),
    notify: z.boolean().default(true),
  })
  .refine((v) => v.fromPeriod <= v.toPeriod, {
    path: ['toPeriod'],
    message: '“Đến tiết” phải sau hoặc bằng “Từ tiết”',
  });
export type AdjustmentInput = z.infer<typeof adjustmentInputSchema>;

/** Thêm / sửa lịch thi: thi tập trung theo khối (grade) hoặc kiểm tra tại lớp (classId) */
export const examInputSchema = z
  .object({
    subjectId: z.string().min(1, 'Chọn môn'),
    grade: z.number().int().min(10).max(12).nullable().optional(),
    classId: z.string().nullable().optional(),
    kind: z.enum(['QUIZ', 'MIDTERM', 'FINAL']),
    title: z.string().trim().min(3, 'Cần nhập tên kỳ thi').max(120),
    date: dateKeyStr,
    startTime: hhmm,
    durationMinutes: z.number().int().min(10).max(240),
    room: optionalText(50),
  })
  .refine((v) => !!v.grade !== !!v.classId, {
    path: ['grade'],
    message: 'Chọn khối (thi tập trung) hoặc lớp (kiểm tra tại lớp)',
  });
export type ExamInput = z.infer<typeof examInputSchema>;

export const proctorsInputSchema = z.object({ teacherIds: z.array(z.string().min(1)).max(10) });
export type ProctorsInput = z.infer<typeof proctorsInputSchema>;

/** Đăng / sửa tin tức */
export const newsInputSchema = z.object({
  title: z.string().trim().min(5, 'Cần nhập tiêu đề').max(200),
  summary: z.string().trim().min(5, 'Cần nhập tóm tắt').max(400),
  content: z.string().trim().max(10000).default(''),
  category: z.enum(['Sự kiện', 'Học vụ', 'Thành tích', 'Tuyển sinh', 'Thông báo']),
  isPinned: z.boolean().default(false),
  publishedAt: dateKeyStr,
});
export type NewsInput = z.infer<typeof newsInputSchema>;
