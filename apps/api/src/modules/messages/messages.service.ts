import { ForbiddenException, Injectable } from '@nestjs/common';
import type { Contact, MessageItem, SendMessageInput, ThreadSummary } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';
import type { RequestUser } from '../../common/types';

const userSelect = {
  id: true,
  role: true,
  fullName: true,
  avatarColor: true,
  isActive: true,
  student: { select: { classId: true, class: { select: { name: true } } } },
  teacher: {
    select: {
      id: true,
      fullName: true,
      gender: true,
      department: true,
      mainSubject: { select: { name: true } },
      homeroomOf: { select: { id: true, name: true } },
    },
  },
} as const;

type UserRow = {
  id: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  fullName: string;
  avatarColor: string;
  student: { classId: string; class: { name: string } } | null;
  teacher: {
    fullName: string;
    gender: 'MALE' | 'FEMALE';
    department: string;
    mainSubject: { name: string } | null;
    homeroomOf: { id: string; name: string }[];
  } | null;
};

/** Mô tả một người liên lạc theo góc nhìn người xem (VD "GVCN 11A3", "Giáo viên Toán"). */
function toContact(u: UserRow, viewerClassId?: string): Contact {
  if (u.teacher) {
    const hr = u.teacher.homeroomOf.find((c) => !viewerClassId || c.id === viewerClassId);
    return {
      userId: u.id,
      name: teacherTitle(u.teacher),
      role:
        hr && viewerClassId
          ? `GVCN ${hr.name}`
          : `Giáo viên ${u.teacher.mainSubject?.name ?? u.teacher.department}`,
      avatarColor: u.avatarColor,
    };
  }
  if (u.student)
    return {
      userId: u.id,
      name: u.fullName,
      role: `HS / Phụ huynh ${u.student.class.name}`,
      avatarColor: u.avatarColor,
    };
  return {
    userId: u.id,
    name: u.fullName,
    role: 'Văn phòng nhà trường',
    avatarColor: u.avatarColor,
  };
}

/**
 * Sổ liên lạc điện tử.
 * Quyền nhắn tin (kiểm tra ở backend):
 * - Học sinh: giáo viên dạy / chủ nhiệm lớp mình + quản trị
 * - Giáo viên: học sinh các lớp mình dạy, giáo viên cùng tổ, quản trị
 * - Quản trị: mọi người
 * Ngoài ra luôn được trả lời người đã nhắn cho mình.
 */
@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  private async viewerClassId(user: RequestUser): Promise<string | undefined> {
    if (user.role !== 'STUDENT') return undefined;
    return (await this.ctx.requireStudent(user.id)).classId;
  }

  /** Danh sách người được phép nhắn tin mới */
  async contacts(user: RequestUser): Promise<Contact[]> {
    const year = await this.ctx.currentYear();
    let where;
    if (user.role === 'STUDENT') {
      const s = await this.ctx.requireStudent(user.id);
      where = {
        OR: [
          { role: 'ADMIN' as const },
          {
            teacher: {
              OR: [
                { assignments: { some: { classId: s.classId } } },
                { homeroomOf: { some: { id: s.classId } } },
              ],
            },
          },
        ],
      };
    } else if (user.role === 'TEACHER') {
      const t = await this.ctx.requireTeacher(user.id);
      const classIds = await this.ctx.teacherClassIds(t.id, year.id);
      where = {
        OR: [
          { role: 'ADMIN' as const },
          { student: { classId: { in: classIds } } },
          { teacher: { department: t.department } },
        ],
      };
    } else {
      where = {};
    }
    const rows = await this.prisma.user.findMany({
      where: { AND: [where, { isActive: true, id: { not: user.id } }] },
      select: userSelect,
      orderBy: [{ role: 'desc' }, { fullName: 'asc' }],
      take: 500,
    });
    const classId = await this.viewerClassId(user);
    return rows.map((u) => toContact(u, classId));
  }

  private async canMessage(user: RequestUser, recipientId: string): Promise<boolean> {
    if (user.role === 'ADMIN') return true;
    const replied = await this.prisma.message.count({
      where: { senderId: recipientId, recipientId: user.id },
    });
    if (replied > 0) return true;
    return (await this.contacts(user)).some((c) => c.userId === recipientId);
  }

  private toItem(
    m: { id: string; body: string; senderId: string; createdAt: Date; readAt: Date | null },
    me: string,
  ): MessageItem {
    return {
      id: m.id,
      body: m.body,
      mine: m.senderId === me,
      createdAt: m.createdAt.toISOString(),
      readAt: m.readAt?.toISOString() ?? null,
    };
  }

  /** Các cuộc hội thoại (mới nhất trước) */
  async threads(user: RequestUser): Promise<ThreadSummary[]> {
    const msgs = await this.prisma.message.findMany({
      where: { OR: [{ senderId: user.id }, { recipientId: user.id }] },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });
    const byOther = new Map<string, typeof msgs>();
    for (const m of msgs) {
      const other = m.senderId === user.id ? m.recipientId : m.senderId;
      byOther.set(other, [...(byOther.get(other) ?? []), m]);
    }
    const users = await this.prisma.user.findMany({
      where: { id: { in: [...byOther.keys()] } },
      select: userSelect,
    });
    const classId = await this.viewerClassId(user);
    return [...byOther.entries()].flatMap(([other, list]) => {
      const u = users.find((x) => x.id === other);
      if (!u) return [];
      return [
        {
          contact: toContact(u, classId),
          lastMessage: this.toItem(list[0]!, user.id),
          unread: list.filter((m) => m.recipientId === user.id && !m.readAt).length,
        },
      ];
    });
  }

  /** Tin nhắn với một người; đánh dấu đã đọc các tin họ gửi cho mình */
  async thread(user: RequestUser, otherId: string): Promise<MessageItem[]> {
    const msgs = await this.prisma.message.findMany({
      where: {
        OR: [
          { senderId: user.id, recipientId: otherId },
          { senderId: otherId, recipientId: user.id },
        ],
      },
      orderBy: { createdAt: 'asc' },
      take: 500,
    });
    await this.prisma.message.updateMany({
      where: { senderId: otherId, recipientId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return msgs.map((m) => this.toItem(m, user.id));
  }

  async send(user: RequestUser, input: SendMessageInput): Promise<MessageItem> {
    if (input.recipientId === user.id) throw new ForbiddenException('Không thể tự nhắn cho mình');
    if (!(await this.canMessage(user, input.recipientId))) {
      throw new ForbiddenException('Bạn không được phép nhắn tin cho người này');
    }
    // Gắn học sinh liên quan để gom theo hồ sơ
    const studentUserId = user.role === 'STUDENT' ? user.id : input.recipientId;
    const student = await this.prisma.student.findUnique({
      where: { userId: studentUserId },
      select: { id: true },
    });
    const m = await this.prisma.message.create({
      data: {
        senderId: user.id,
        recipientId: input.recipientId,
        body: input.body,
        studentId: student?.id ?? null,
      },
    });
    return this.toItem(m, user.id);
  }

  unreadCount(userId: string): Promise<number> {
    return this.prisma.message.count({ where: { recipientId: userId, readAt: null } });
  }
}
