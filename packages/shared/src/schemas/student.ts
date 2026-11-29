import { z } from 'zod';
import { isDateKey } from '../constants/dates';
import { SESSIONS } from '../constants/periods';
import './zod-vi';

const dateKey = (msg: string) => z.string().refine(isDateKey, { message: msg });

/** Gửi đơn xin nghỉ học */
export const leaveRequestSchema = z
  .object({
    fromDate: dateKey('Ngày nghỉ không hợp lệ'),
    toDate: dateKey('Ngày nghỉ không hợp lệ'),
    session: z.enum(SESSIONS).nullable().default(null),
    reason: z.string().trim().min(3, 'Cần nhập lý do nghỉ').max(500),
    submittedBy: z.string().trim().max(100).optional(),
  })
  .refine((v) => v.fromDate <= v.toDate, {
    path: ['toDate'],
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
  });
export type LeaveRequestInput = z.infer<typeof leaveRequestSchema>;

/** Gửi tin nhắn sổ liên lạc */
export const sendMessageSchema = z.object({
  recipientId: z.string().min(1, 'Chọn người nhận'),
  body: z.string().trim().min(1, 'Nhập nội dung tin nhắn').max(2000),
});
export type SendMessageInput = z.infer<typeof sendMessageSchema>;

/** Trả lời khảo sát: { [mã câu hỏi]: câu trả lời } */
export const surveyAnswerSchema = z.object({
  answers: z.record(
    z.string(),
    z.union([z.string().max(2000), z.number().int().min(1).max(5), z.array(z.string().max(200))]),
  ),
});
export type SurveyAnswerInput = z.infer<typeof surveyAnswerSchema>;

/** Yêu cầu cập nhật thông tin hồ sơ */
export const profileUpdateRequestSchema = z.object({
  field: z.string().trim().min(1, 'Chọn thông tin cần sửa').max(100),
  value: z.string().trim().min(2, 'Ghi rõ thông tin đúng').max(500),
});
export type ProfileUpdateRequestInput = z.infer<typeof profileUpdateRequestSchema>;
