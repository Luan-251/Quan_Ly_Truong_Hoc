import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';

/** Độ khó bcrypt. 10 là mức cân bằng giữa an toàn và tốc độ cho máy chủ nhỏ. */
export const BCRYPT_ROUNDS = 10;

/**
 * Bản băm của một chuỗi bất kỳ, dùng để so sánh "giả" khi không tìm thấy tài khoản
 * → thời gian phản hồi giống nhau, kẻ xấu không đoán được mã nào tồn tại.
 */
export const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', BCRYPT_ROUNDS);

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Mật khẩu tạm ngẫu nhiên cho tài khoản mới / đặt lại mật khẩu (VD "SM-k7Qp2x9W").
 * Dùng crypto an toàn; người dùng bắt buộc đổi ở lần đăng nhập đầu.
 */
export function temporaryPassword(): string {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(8);
  let s = '';
  for (const b of bytes) s += chars[b % chars.length];
  // Bảo đảm có cả chữ và số
  return `SM-${s}${(bytes[0] ?? 0) % 10}`;
}
