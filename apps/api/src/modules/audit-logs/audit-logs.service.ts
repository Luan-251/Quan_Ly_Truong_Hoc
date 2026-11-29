import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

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

  /** Danh sách nhật ký mới nhất (phân trang đơn giản). */
  async list(page: number, pageSize: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { username: true, fullName: true, role: true } } },
      }),
      this.prisma.auditLog.count(),
    ]);
    return { items, total, page, pageSize };
  }
}
