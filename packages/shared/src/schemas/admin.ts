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
