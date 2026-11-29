import { Injectable } from '@nestjs/common';
import type { ClassBrief } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';

@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Các lớp của năm học hiện tại (lọc theo khối nếu có) */
  async list(grade?: number): Promise<ClassBrief[]> {
    const year = await this.ctx.currentYear();
    const rows = await this.prisma.class.findMany({
      where: { schoolYearId: year.id, ...(grade ? { grade } : {}) },
      include: {
        homeroomTeacher: { select: { fullName: true, gender: true } },
        students: { select: { gender: true } },
      },
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    });
    // Sắp 10A2 trước 10A10
    rows.sort(
      (a, b) =>
        a.grade - b.grade ||
        Number(a.name.replace(/^\d+[A-Z]+/, '')) - Number(b.name.replace(/^\d+[A-Z]+/, '')),
    );
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      grade: c.grade,
      room: c.room,
      combination: c.combination,
      homeroomTeacherId: c.homeroomTeacherId,
      homeroomTeacher: c.homeroomTeacher ? teacherTitle(c.homeroomTeacher) : null,
      studentCount: c.students.length,
      femaleCount: c.students.filter((s) => s.gender === 'FEMALE').length,
    }));
  }
}
