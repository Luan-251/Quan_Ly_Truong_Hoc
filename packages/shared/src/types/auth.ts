import type { Role } from '../constants/roles';

/** Thông tin người dùng đang đăng nhập (trả về từ /api/auth/me và khi đăng nhập). */
export interface AuthUser {
  id: string;
  username: string;
  role: Role;
  fullName: string;
  /** Dòng phụ dưới tên, VD "Học sinh · 11A3" */
  subtitle: string;
  avatarColor: string;
  mustChangePassword: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Thời hạn access token (giây) */
  expiresIn: number;
}

export interface LoginResponse extends AuthTokens {
  user: AuthUser;
}

/** Cấu trúc lỗi chuẩn mà API trả về. */
export interface ApiError {
  statusCode: number;
  message: string;
  errors?: { path: string; message: string }[];
}
