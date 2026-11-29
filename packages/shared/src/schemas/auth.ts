import { z } from 'zod';
import { ROLES } from '../constants/roles';
import './zod-vi';

export const PASSWORD_MIN_LENGTH = 8;

export const loginSchema = z.object({
  role: z.enum(ROLES),
  username: z.string().trim().min(1, 'Vui lòng nhập mã đăng nhập').max(50),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(100),
  remember: z.boolean().default(false),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Mật khẩu mới tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`)
      .max(100)
      .regex(/[A-Za-z]/, 'Mật khẩu mới phải có ít nhất 1 chữ cái')
      .regex(/\d/, 'Mật khẩu mới phải có ít nhất 1 chữ số'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu mới'),
    /** Giữ lựa chọn "ghi nhớ đăng nhập" cho phiên mới sau khi đổi mật khẩu */
    remember: z.boolean().optional(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Hai lần nhập mật khẩu mới chưa khớp',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});
export type RefreshInput = z.infer<typeof refreshSchema>;
