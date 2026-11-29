import { Injectable, Logger } from '@nestjs/common';
import type { AuditLogItem } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { describeAction } from './describe';

export function toAuditItem(r: {
  id: string;
  createdAt: Date;
  action: string;
  entity: string | null;
  entityId: string | null;
  detail: string | null;
  ip: string | null;
  user: { username: string; fullName: string } | null;
}): AuditLogItem {
  const d = describeAction(r.action);
  return {
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    username: r.user?.username ?? null,
    fullName: r.user?.fullName ?? null,
    action: r.action,
    label: d.label,
    category: d.category,
    entity: r.entity,
    entityId: r.entityId,
    detail: r.detail,
    ip: r.ip,
  };
}

export interface AuditEntry {
  userId: string | null;
  action: string;
  entity?: string | null;
  entityId?: string | null;
  detail?: string | null;
  ip?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Ghi một dòng nhật ký. Không bao giờ ném lỗi ra ngoài (ghi log thất bại không được làm hỏng nghiệp vụ). */
  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: entry.userId,
          action: entry.action,
          entity: entry.entity ?? null,
          entityId: entry.entityId ?? null,
          detail: entry.detail ?? null,
          ip: entry.ip ?? null,
          userAgent: entry.userAgent?.slice(0, 300) ?? null,
        },
      });
    } catch (err) {
      this.logger.warn(`Không ghi được nhật ký: ${String(err)}`);
    }
  }

  /**
   * Danh sách nhật ký (mới nhất trước), lọc theo nhóm và từ khóa.
   * Nhóm được suy ra từ mã hành động nên lọc trong bộ nhớ trên tối đa 2000 dòng gần nhất.
   */
  async list(params: { page: number; pageSize: number; category?: string; q?: string }) {
    const q = params.q?.trim();
    const rows = await this.prisma.auditLog.findMany({
      where: q
        ? {
            OR: [
              { action: { contains: q, mode: 'insensitive' } },
              { detail: { contains: q, mode: 'insensitive' } },
              { user: { username: { contains: q, mode: 'insensitive' } } },
              { user: { fullName: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {},
      orderBy: { createdAt: 'desc' },
      take: 2000,
      include: { user: { select: { username: true, fullName: true } } },
    });
    const items = rows
      .map((r) => toAuditItem(r))
      .filter((r) => !params.category || r.category === params.category);
    const start = (params.page - 1) * params.pageSize;
    return {
      items: items.slice(start, start + params.pageSize),
      total: items.length,
      page: params.page,
      pageSize: params.pageSize,
    };
  }
}
