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
