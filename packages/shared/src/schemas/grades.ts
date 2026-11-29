import { z } from 'zod';
import './zod-vi';

/** Một con điểm: 0–10, tối đa 2 chữ số thập phân; null = chưa có điểm */
export const scoreValueSchema = z
  .number()
  .min(0, 'Điểm nằm ngoài thang 0–10')
  .max(10, 'Điểm nằm ngoài thang 0–10')
  .refine(
    (v) => Math.round(v * 100) === v * 100 || Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
    {
      message: 'Điểm tối đa 2 chữ số thập phân',
    },
  )
  .nullable();

/** Khóa xác định một bảng điểm */
export const gradeSheetKeySchema = z.object({
  classId: z.string().min(1),
  subjectId: z.string().min(1),
  semesterId: z.string().min(1),
});
export type GradeSheetKey = z.infer<typeof gradeSheetKeySchema>;

/** Lưu nháp bảng điểm */
export const saveGradeSheetSchema = gradeSheetKeySchema.extend({
  regularColumns: z.number().int().min(1).max(8).optional(),
  rows: z
    .array(
      z.object({
        studentId: z.string().min(1),
        regular: z.array(scoreValueSchema).max(8),
        midterm: scoreValueSchema,
        final: scoreValueSchema,
      }),
    )
    .max(80),
});
export type SaveGradeSheetInput = z.infer<typeof saveGradeSheetSchema>;

/** Lưu điểm danh một lớp theo ngày + tiết (tiết 0 = cả ngày) */
export const saveAttendanceSchema = z.object({
  classId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ'),
  periodNumber: z.number().int().min(0).max(9),
  records: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(['PRESENT', 'EXCUSED', 'UNEXCUSED', 'LATE']),
        note: z.string().trim().max(200).default(''),
      }),
    )
    .max(80),
});
export type SaveAttendanceInput = z.infer<typeof saveAttendanceSchema>;

/** GVCN duyệt / từ chối đơn xin nghỉ */
export const reviewLeaveSchema = z.object({
  approve: z.boolean(),
  note: z.string().trim().max(300).optional(),
});
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;

/** GVCN đánh giá rèn luyện học kỳ */
export const setConductSchema = z.object({
  studentId: z.string().min(1),
  conduct: z.enum(['GOOD', 'FAIR', 'PASS', 'FAIL']),
});
export type SetConductInput = z.infer<typeof setConductSchema>;

/** Gửi nhắc nhở: GV → một lớp mình dạy / tất cả lớp mình dạy; QT → toàn trường / khối / lớp */
export const sendReminderSchema = z
  .object({
    target: z.enum(['CLASS', 'MY_CLASSES', 'GRADE', 'SCHOOL']),
    classId: z.string().optional(),
    grade: z.number().int().min(10).max(12).optional(),
    type: z.enum(['EXAM', 'HOMEWORK', 'NOTICE']),
    title: z.string().trim().min(3, 'Cần nhập tiêu đề').max(150),
    body: z.string().trim().max(2000).default(''),
    dueDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .refine((v) => v.target !== 'CLASS' || !!v.classId, { path: ['classId'], message: 'Chọn lớp' })
  .refine((v) => v.target !== 'GRADE' || !!v.grade, { path: ['grade'], message: 'Chọn khối' });
export type SendReminderInput = z.infer<typeof sendReminderSchema>;
