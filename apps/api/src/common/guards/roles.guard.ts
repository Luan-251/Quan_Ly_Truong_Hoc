import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@school/shared';
import { IS_PUBLIC_KEY, ROLES_KEY } from '../decorators';
import type { RequestUser } from '../types';

/**
 * Guard toàn cục kiểm tra vai trò, chạy SAU JwtAuthGuard.
 * Route không có @Roles(...) → mọi người đã đăng nhập đều vào được.
 * Phân quyền luôn kiểm tra ở backend, không chỉ ẩn nút ở frontend.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (!required || required.length === 0) return true;

    const user = context.switchToHttp().getRequest<{ user?: RequestUser }>().user;
    if (!user || !required.includes(user.role)) {
      throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
    }
    return true;
  }
}
