import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  fromDateKey,
  toDateKey,
  todayKey,
  type AdminTeacherRow,
  type AssignmentInput,
  type CreatedAccount,
  type TeacherInput,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';
import { hashPassword, temporaryPassword } from '../auth/password';

/**
 * Quản trị giáo viên: danh sách, sửa thông tin, phân công giảng dạy, chủ nhiệm.
 * Đổi phân công → cập nhật luôn giáo viên trong TKB của năm học hiện tại.
 */
@Injectable()
export class TeachersAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Học kỳ hiện tại (hoặc gần nhất) để đếm số tiết/tuần */
  private async semesterId() {
    const year = await this.ctx.currentYear();
    const today = todayKey();
    return (
      year.semesters.filter((s) => toDateKey(s.startDate) <= today).at(-1) ?? year.semesters[0]
    )?.id;
  }

  async list(q?: string): Promise<AdminTeacherRow[]> {
    const year = await this.ctx.currentYear();
    const semId = await this.semesterId();
    const term = q?.trim();
    const rows = await this.prisma.teacher.findMany({
      where: term
        ? {
            OR: [
              { fullName: { contains: term, mode: 'insensitive' } },
              { code: { contains: term, mode: 'insensitive' } },
              { department: { contains: term, mode: 'insensitive' } },
              { mainSubject: { name: { contains: term, mode: 'insensitive' } } },
            ],
          }
        : {},
      include: {
        user: { select: { avatarColor: true, email: true, phone: true } },
        mainSubject: { select: { id: true, name: true } },
        homeroomOf: { where: { schoolYearId: year.id }, select: { id: true, name: true } },
        assignments: {
          where: { class: { schoolYearId: year.id } },
          include: {
            class: { select: { id: true, name: true } },
            subject: { select: { code: true } },
          },
        },
        _count: { select: { timetableSlots: { where: { semesterId: semId } } } },
      },
      orderBy: { code: 'asc' },
    });
    return rows.map((t) => {
      const byClass = new Map<string, { id: string; name: string; subjects: string[] }>();
      for (const a of t.assignments) {
        const c = byClass.get(a.class.id) ?? { ...a.class, subjects: [] };
        c.subjects.push(a.subject.code);
        byClass.set(a.class.id, c);
      }
      return {
        id: t.id,
        userId: t.userId,
        code: t.code,
        fullName: t.fullName,
        title: teacherTitle(t),
        gender: t.gender,
        department: t.department,
        mainSubject: t.mainSubject,
        weeklyQuota: t.weeklyQuota,
        weeklyLessons: t._count.timetableSlots,
        status: t.status,
        position: t.position,
        qualification: t.qualification,
        rank: t.rank,
        email: t.user.email,
        phone: t.user.phone,
        avatarColor: t.user.avatarColor,
        homeroomClass: t.homeroomOf[0] ?? null,
        classes: [...byClass.values()].sort((a, b) =>
          a.name.localeCompare(b.name, 'vi', { numeric: true }),
        ),
      };
    });
  }

  /** Gán / bỏ chủ nhiệm (mỗi lớp 1 GVCN, mỗi GV tối đa 1 lớp chủ nhiệm) */
  private async setHomeroom(
    tx: Prisma.TransactionClient,
    teacherId: string,
    classId: string | null,
  ) {
    const year = await this.ctx.currentYear();
    await tx.class.updateMany({
      where: { homeroomTeacherId: teacherId, schoolYearId: year.id },
      data: { homeroomTeacherId: null },
    });
    if (classId) {
      const cls = await tx.class.findFirst({ where: { id: classId, schoolYearId: year.id } });
      if (!cls) throw new BadRequestException('Lớp chủ nhiệm không hợp lệ');
      await tx.class.update({ where: { id: classId }, data: { homeroomTeacherId: teacherId } });
    }
  }

  async update(id: string, input: TeacherInput) {
    const t = await this.prisma.teacher.findUnique({ where: { id } });
    if (!t) throw new NotFoundException('Không tìm thấy giáo viên');
    await this.prisma.$transaction(async (tx) => {
      await tx.teacher.update({
        where: { id },
        data: {
          fullName: input.fullName,
          gender: input.gender,
          department: input.department,
          mainSubject: input.mainSubjectId
            ? { connect: { id: input.mainSubjectId } }
            : { disconnect: true },
          weeklyQuota: input.weeklyQuota,
          status: input.status,
          position: input.position ?? null,
          qualification: input.qualification ?? null,
          rank: input.rank ?? null,
          user: {
            update: {
              fullName: input.fullName,
              email: input.email ?? null,
              phone: input.phone ?? null,
            },
          },
        },
      });
      if (input.homeroomClassId !== undefined)
        await this.setHomeroom(tx, id, input.homeroomClassId);
    });
    return (await this.list()).find((x) => x.id === id);
  }

  /** Thêm giáo viên: mã tự cấp GV####, tài khoản mật khẩu tạm (hiện một lần) */
  async create(
    input: TeacherInput,
  ): Promise<{ teacher: AdminTeacherRow | undefined; account: CreatedAccount }> {
    const last = await this.prisma.teacher.findFirst({
      where: { code: { startsWith: 'GV' } },
      orderBy: { code: 'desc' },
      select: { code: true },
    });
    const code = `GV${String((last ? Number(last.code.slice(2)) : 0) + 1).padStart(4, '0')}`;
    const password = temporaryPassword();
    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: code,
          passwordHash: await hashPassword(password),
          role: 'TEACHER',
          fullName: input.fullName,
          email: input.email ?? null,
          phone: input.phone ?? null,
          mustChangePassword: true,
        },
      });
      const t = await tx.teacher.create({
        data: {
          userId: user.id,
          code,
          fullName: input.fullName,
          gender: input.gender,
          department: input.department,
          mainSubjectId: input.mainSubjectId ?? null,
          weeklyQuota: input.weeklyQuota,
          status: input.status,
          position: input.position ?? null,
          qualification: input.qualification ?? null,
          rank: input.rank ?? null,
          joinedAt: fromDateKey(todayKey()),
        },
      });
      if (input.homeroomClassId) await this.setHomeroom(tx, t.id, input.homeroomClassId);
      return t;
    });
    return {
      teacher: (await this.list()).find((x) => x.id === created.id),
      account: { username: code, temporaryPassword: password },
    };
  }

  /**
   * Phân công: giáo viên dạy môn `subjectId` ở đúng các lớp `classIds` (năm học hiện tại).
   * - Lớp mới được chọn: giáo viên này thay giáo viên cũ của môn đó ở lớp đó.
   * - Lớp bị bỏ chọn: môn đó ở lớp đó chưa có giáo viên (cần phân công người khác).
   * TKB (TimetableSlot) của năm học được cập nhật theo.
   */
  async setAssignments(id: string, input: AssignmentInput) {
    const year = await this.ctx.currentYear();
    const t = await this.prisma.teacher.findUnique({ where: { id } });
    if (!t) throw new NotFoundException('Không tìm thấy giáo viên');
    const classes = await this.prisma.class.findMany({
      where: { id: { in: input.classIds }, schoolYearId: year.id },
      select: { id: true },
    });
    if (classes.length !== input.classIds.length) {
      throw new BadRequestException('Có lớp không thuộc năm học hiện tại');
    }
    const semesterIds = year.semesters.map((s) => s.id);
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.teachingAssignment.findMany({
        where: { teacherId: id, subjectId: input.subjectId, class: { schoolYearId: year.id } },
      });
      const removed = current
        .filter((a) => !input.classIds.includes(a.classId))
        .map((a) => a.classId);
      if (removed.length) {
        await tx.teachingAssignment.deleteMany({
          where: { teacherId: id, subjectId: input.subjectId, classId: { in: removed } },
        });
        await tx.timetableSlot.updateMany({
          where: {
            classId: { in: removed },
            subjectId: input.subjectId,
            semesterId: { in: semesterIds },
          },
          data: { teacherId: null },
        });
      }
      for (const classId of input.classIds) {
        await tx.teachingAssignment.upsert({
          where: { classId_subjectId: { classId, subjectId: input.subjectId } },
          update: { teacherId: id },
          create: { classId, subjectId: input.subjectId, teacherId: id },
        });
      }
      if (input.classIds.length) {
        await tx.timetableSlot.updateMany({
          where: {
            classId: { in: input.classIds },
            subjectId: input.subjectId,
            semesterId: { in: semesterIds },
          },
          data: { teacherId: id },
        });
        // Bảng điểm đang nhập của học kỳ năm nay chuyển sang giáo viên mới
        await tx.gradeSheet.updateMany({
          where: {
            classId: { in: input.classIds },
            subjectId: input.subjectId,
            semesterId: { in: semesterIds },
            status: 'DRAFT',
          },
          data: { teacherId: id },
        });
      }
    });
    return (await this.list()).find((x) => x.id === id);
  }
}
