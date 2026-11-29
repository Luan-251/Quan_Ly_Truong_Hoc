import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';
import { AuditLogsService } from '../../modules/audit-logs/audit-logs.service';
import { SKIP_AUDIT_KEY } from '../decorators';
import type { RequestUser } from '../types';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Tự động ghi nhật ký cho mọi request thay đổi dữ liệu (POST/PUT/PATCH/DELETE)
 * khi request thành công. Route nào tự ghi chi tiết hơn thì gắn @SkipAudit().
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly audit: AuditLogsService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request & { user?: RequestUser }>();
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_AUDIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip || !MUTATING_METHODS.has(req.method)) return next.handle();

    return next.handle().pipe(
      tap(() => {
        // Không chờ (fire-and-forget) để không làm chậm phản hồi; lỗi ghi log được nuốt trong service
        void this.audit.record({
          userId: req.user?.id ?? null,
          action: `${req.method} ${req.route?.path ?? req.path}`,
          entityId: typeof req.params?.id === 'string' ? req.params.id : null,
          ip: req.ip ?? null,
          userAgent: req.headers['user-agent'] ?? null,
        });
      }),
    );
  }
}
