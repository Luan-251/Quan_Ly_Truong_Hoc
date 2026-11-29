import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  formatDateKey,
  type ReminderItem,
  type SendReminderInput,
  type SentReminder,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';
import type { RequestUser } from '../../common/types';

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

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

  /**
   * Gửi nhắc nhở. Mỗi lớp nhận một bản nhắc nhở riêng (để biết lớp nào đã xem bao nhiêu).
   * - Giáo viên: chỉ gửi cho lớp mình dạy / chủ nhiệm (CLASS hoặc MY_CLASSES)
   * - Quản trị: gửi toàn trường (SCHOOL), theo khối (GRADE) hoặc một lớp (CLASS)
   */
  async send(user: RequestUser, input: SendReminderInput): Promise<{ count: number }> {
    const year = await this.ctx.currentYear();
    let classIds: string[] = [];
    if (user.role === 'TEACHER') {
      const t = await this.ctx.requireTeacher(user.id);
      const mine = await this.ctx.teacherClassIds(t.id, year.id);
      if (input.target === 'MY_CLASSES') classIds = mine;
      else if (input.target === 'CLASS' && input.classId && mine.includes(input.classId)) {
        classIds = [input.classId];
      } else throw new ForbiddenException('Giáo viên chỉ gửi nhắc nhở cho lớp mình dạy');
    } else if (user.role === 'ADMIN') {
      const where =
        input.target === 'CLASS'
          ? { id: input.classId }
          : input.target === 'GRADE'
            ? { grade: input.grade }
            : {};
      classIds = (
        await this.prisma.class.findMany({
          where: { ...where, schoolYearId: year.id },
          select: { id: true },
        })
      ).map((c) => c.id);
    } else {
      throw new ForbiddenException('Không có quyền gửi nhắc nhở');
    }
    if (!classIds.length) throw new BadRequestException('Không có lớp nào để gửi');
    const body =
      (input.body || input.title) + (input.dueDate ? ` Hạn: ${formatDateKey(input.dueDate)}.` : '');
    const students = await this.prisma.student.findMany({
      where: { classId: { in: classIds } },
      select: { userId: true, classId: true },
    });
    await this.prisma.$transaction(
      classIds.map((classId) =>
        this.prisma.reminder.create({
          data: {
            title: input.title,
            body,
            type: input.type,
            senderId: user.id,
            classId,
            recipients: {
              createMany: {
                data: students
                  .filter((s) => s.classId === classId)
                  .map((s) => ({ userId: s.userId })),
              },
            },
          },
        }),
      ),
    );
    return { count: classIds.length };
  }

  /** Nhắc nhở tôi đã gửi (mới nhất trước) kèm số người đã xem */
  async sent(userId: string): Promise<SentReminder[]> {
    const rows = await this.prisma.reminder.findMany({
      where: { senderId: userId },
      include: {
        class: { select: { name: true } },
        recipients: { select: { readAt: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      type: r.type,
      target: r.class ? `Lớp ${r.class.name}` : `${r.recipients.length} người nhận`,
      createdAt: r.createdAt.toISOString(),
      recipients: r.recipients.length,
      read: r.recipients.filter((x) => x.readAt).length,
    }));
  }
}
