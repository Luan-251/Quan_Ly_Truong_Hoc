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
