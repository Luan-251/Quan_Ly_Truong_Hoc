import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Role } from '@school/shared';
import type { RequestUser } from '../types';

export const IS_PUBLIC_KEY = 'isPublic';
/** Đánh dấu route không cần đăng nhập (VD: /auth/login). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
/** Chỉ cho phép các vai trò được liệt kê. VD: @Roles('ADMIN') */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const ALLOW_PASSWORD_CHANGE_PENDING_KEY = 'allowPasswordChangePending';
/**
 * Cho phép gọi route kể cả khi người dùng CHƯA đổi mật khẩu lần đầu
 * (VD: /auth/me, /auth/change-password, /auth/logout).
 * Các route khác sẽ bị chặn với mã 403 cho đến khi đổi mật khẩu.
 */
export const AllowPasswordChangePending = () =>
  SetMetadata(ALLOW_PASSWORD_CHANGE_PENDING_KEY, true);

export const SKIP_AUDIT_KEY = 'skipAudit';
/** Không ghi nhật ký tự động (route tự ghi nhật ký riêng, VD: đăng nhập). */
export const SkipAudit = () => SetMetadata(SKIP_AUDIT_KEY, true);

/** Lấy người dùng đang đăng nhập trong controller: `@CurrentUser() user: RequestUser` */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestUser | undefined => {
    const req = ctx.switchToHttp().getRequest<{ user?: RequestUser }>();
    return req.user;
  },
);
