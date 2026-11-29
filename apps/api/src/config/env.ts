import { z } from 'zod';

/**
 * Kiểm tra biến môi trường khi khởi động.
 * Thiếu hoặc sai biến bắt buộc → ứng dụng dừng ngay với thông báo rõ ràng.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'Thiếu DATABASE_URL'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET phải dài ít nhất 32 ký tự'),
  /** Thời hạn access token (giây) */
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  /** Thời hạn refresh token khi KHÔNG chọn "ghi nhớ đăng nhập" (ngày) */
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(1),
  /** Thời hạn refresh token khi chọn "ghi nhớ đăng nhập" (ngày) */
  JWT_REFRESH_REMEMBER_DAYS: z.coerce.number().int().positive().default(30),
  /** Danh sách origin được gọi API, cách nhau bởi dấu phẩy */
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  /** Số lần đăng nhập tối đa mỗi phút cho mỗi IP */
  LOGIN_RATE_LIMIT: z.coerce.number().int().positive().default(5),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Biến môi trường không hợp lệ:\n${msg}\nXem file .env.example`);
  }
  return parsed.data;
}
