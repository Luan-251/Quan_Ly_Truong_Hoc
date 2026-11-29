import bcrypt from 'bcryptjs';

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
