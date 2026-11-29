import { Injectable } from '@nestjs/common';
import { toDateKey, type TeacherProfile, type TeachingClass } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';

const subjectSelect = { id: true, code: true, name: true, shortName: true, color: true } as const;

@Injectable()
export class TeachersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Các lớp giáo viên dạy / chủ nhiệm trong năm học hiện tại (kèm môn dạy, sĩ số). */
  async teachingClasses(teacherId: string): Promise<TeachingClass[]> {
    const year = await this.ctx.currentYear();
    const classes = await this.prisma.class.findMany({
      where: {
        schoolYearId: year.id,
        OR: [{ assignments: { some: { teacherId } } }, { homeroomTeacherId: teacherId }],
      },
      include: {
        assignments: {
          where: { teacherId },
          include: { subject: { select: { ...subjectSelect, sortOrder: true } } },
        },
        _count: { select: { students: true } },
      },
      orderBy: { name: 'asc' },
    });
    return classes.map((c) => ({
      id: c.id,
      name: c.name,
      grade: c.grade,
      room: c.room,
      studentCount: c._count.students,
      isHomeroom: c.homeroomTeacherId === teacherId,
      subjects: c.assignments
        .map((a) => a.subject)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(({ sortOrder: _s, ...rest }) => rest),
    }));
  }

  async me(userId: string): Promise<TeacherProfile> {
    const t = await this.ctx.requireTeacher(userId);
    const [user, year, main, classes] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { email: true, phone: true, avatarColor: true, lastLoginAt: true },
      }),
      this.ctx.currentYear(),
      t.mainSubjectId
        ? this.prisma.subject.findUnique({ where: { id: t.mainSubjectId }, select: subjectSelect })
        : null,
      this.teachingClasses(t.id),
    ]);
    return {
      id: t.id,
      code: t.code,
      fullName: t.fullName,
      title: teacherTitle(t),
      gender: t.gender,
      dateOfBirth: t.dateOfBirth ? toDateKey(t.dateOfBirth) : null,
      email: user.email,
      phone: user.phone,
      address: t.address,
      department: t.department,
      position: t.position,
      qualification: t.qualification,
      rank: t.rank,
      joinedAt: t.joinedAt ? toDateKey(t.joinedAt) : null,
      weeklyQuota: t.weeklyQuota,
      status: t.status,
      avatarColor: user.avatarColor,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      mainSubject: main,
      schoolYearName: year.name,
      classes,
    };
  }
}
