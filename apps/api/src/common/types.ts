import type { Role } from '@school/shared';

/** Nội dung (payload) của access token JWT. */
export interface JwtPayload {
  /** id người dùng */
  sub: string;
  role: Role;
  username: string;
  /** must change password: true nếu chưa đổi mật khẩu lần đầu */
  mcp: boolean;
}

/** Người dùng gắn vào request sau khi JwtAuthGuard xác thực thành công. */
export interface RequestUser {
  id: string;
  role: Role;
  username: string;
  mustChangePassword: boolean;
}
