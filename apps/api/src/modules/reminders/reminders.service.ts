import { Injectable, NotFoundException } from '@nestjs/common';
import type { ReminderItem } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { teacherTitle } from '../../common/school/school-context.service';

/** Tên người gửi hiển thị: "Cô Trần Thu Hà" / "Ban giám hiệu" */
export function senderName(u: {
  fullName: string;
  role: string;
  teacher: { fullName: string; gender: 'MALE' | 'FEMALE' } | null;
}): string {
  if (u.teacher) return teacherTitle(u.teacher);
  if (u.role === 'ADMIN') return 'Ban giám hiệu';
  return u.fullName;
}

const senderSelect = {
  fullName: true,
  role: true,
  teacher: { select: { fullName: true, gender: true } },
} as const;

@Injectable()
export class RemindersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Nhắc nhở gửi đến người dùng (mới nhất trước) */
  async mine(userId: string): Promise<ReminderItem[]> {
    const rows = await this.prisma.reminderRecipient.findMany({
      where: { userId },
      include: { reminder: { include: { sender: { select: senderSelect } } } },
      orderBy: { reminder: { createdAt: 'desc' } },
    });
    return rows.map((r) => ({
      id: r.reminder.id,
      title: r.reminder.title,
      body: r.reminder.body,
      type: r.reminder.type,
      senderName: senderName(r.reminder.sender),
      createdAt: r.reminder.createdAt.toISOString(),
      readAt: r.readAt?.toISOString() ?? null,
    }));
  }

  unreadCount(userId: string): Promise<number> {
    return this.prisma.reminderRecipient.count({ where: { userId, readAt: null } });
  }

  /** Đánh dấu đã xem (chỉ nhắc nhở của chính mình) */
  async markRead(userId: string, reminderId: string): Promise<{ ok: true }> {
    const r = await this.prisma.reminderRecipient.updateMany({
      where: { userId, reminderId, readAt: null },
      data: { readAt: new Date() },
    });
    if (r.count === 0) {
      const exists = await this.prisma.reminderRecipient.count({ where: { userId, reminderId } });
      if (!exists) throw new NotFoundException('Không tìm thấy nhắc nhở');
    }
    return { ok: true };
  }

  async markAllRead(userId: string): Promise<{ count: number }> {
    const r = await this.prisma.reminderRecipient.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { count: r.count };
  }
}
