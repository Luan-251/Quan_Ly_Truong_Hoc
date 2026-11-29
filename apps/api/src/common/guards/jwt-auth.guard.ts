import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { ALLOW_PASSWORD_CHANGE_PENDING_KEY, IS_PUBLIC_KEY } from '../decorators';
import type { JwtPayload, RequestUser } from '../types';

/**
 * Guard toàn cục: mọi route đều cần access token hợp lệ,
 * trừ route có @Public().
 *
 * Token gửi trong header:  Authorization: Bearer <accessToken>
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const req = context.switchToHttp().getRequest<Request & { user?: RequestUser }>();
    const token = extractBearer(req.headers.authorization);
    if (!token) throw new UnauthorizedException('Bạn cần đăng nhập để tiếp tục');

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }

    req.user = {
      id: payload.sub,
      role: payload.role,
      username: payload.username,
      mustChangePassword: payload.mcp,
    };

    // Lần đầu đăng nhập: chỉ được gọi các route cho phép cho tới khi đổi mật khẩu
    const allowPending = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PASSWORD_CHANGE_PENDING_KEY,
      targets,
    );
    if (payload.mcp && !allowPending) {
      throw new ForbiddenException('Bạn cần đổi mật khẩu trước khi sử dụng hệ thống');
    }
    return true;
  }
}

export function extractBearer(header: string | undefined): string | null {
  if (!header) return null;
  const [type, value] = header.split(' ');
  return type === 'Bearer' && value ? value : null;
}
