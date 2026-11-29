import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  calcSubjectAverage,
  toDateKey,
  todayKey,
  type ClassBrief,
  type ClassDetail,
  type ClassUpdateInput,
} from '@school/shared';
import { scoresOf } from '../grades/grade-report.service';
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

  async detail(id: string): Promise<ClassDetail> {
    const year = await this.ctx.currentYear();
    const brief = (await this.list()).find((c) => c.id === id);
    if (!brief) throw new NotFoundException('Không tìm thấy lớp');
    const today = todayKey();
    const sem = year.semesters.filter((s) => toDateKey(s.startDate) <= today).at(-1);
    const [assignments, subjects, sheets, students] = await Promise.all([
      this.prisma.teachingAssignment.findMany({
        where: { classId: id },
        include: { teacher: { select: { id: true, fullName: true, gender: true } } },
      }),
      this.prisma.subject.findMany({ orderBy: { sortOrder: 'asc' } }),
      sem
        ? this.prisma.gradeSheet.findMany({
            where: { classId: id, semesterId: sem.id },
            include: { grades: true },
          })
        : [],
      this.prisma.student.findMany({ where: { classId: id }, select: { id: true } }),
    ]);
    // TB lớp = trung bình các TB môn (tạm tính) của mọi học sinh
    const avgs: number[] = [];
    for (const st of students) {
      for (const sh of sheets) {
        const v = calcSubjectAverage(scoresOf(sh.grades, st.id, sh.regularColumns))?.value;
        if (v !== undefined) avgs.push(v);
      }
    }
    return {
      ...brief,
      average: avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null,
      assignments: subjects
        .filter((s) => s.weeklyPeriods > 0)
        .map((s) => {
          const a = assignments.find((x) => x.subjectId === s.id);
          return {
            subjectId: s.id,
            subjectName: s.name,
            teacherId: a?.teacher.id ?? null,
            teacherName: a ? teacherTitle(a.teacher) : null,
          };
        }),
    };
  }

  /** Sửa phòng, tổ hợp, GVCN (mỗi GV chủ nhiệm tối đa 1 lớp) */
  async update(id: string, input: ClassUpdateInput): Promise<ClassDetail> {
    const year = await this.ctx.currentYear();
    const cls = await this.prisma.class.findFirst({ where: { id, schoolYearId: year.id } });
    if (!cls) throw new NotFoundException('Không tìm thấy lớp');
    if (input.homeroomTeacherId) {
      const t = await this.prisma.teacher.findUnique({ where: { id: input.homeroomTeacherId } });
      if (!t) throw new BadRequestException('Giáo viên không tồn tại');
    }
    await this.prisma.$transaction(async (tx) => {
      if (input.homeroomTeacherId) {
        await tx.class.updateMany({
          where: {
            homeroomTeacherId: input.homeroomTeacherId,
            schoolYearId: year.id,
            id: { not: id },
          },
          data: { homeroomTeacherId: null },
        });
      }
      await tx.class.update({
        where: { id },
        data: {
          room: input.room ?? null,
          combination: input.combination ?? null,
          ...(input.homeroomTeacherId !== undefined
            ? { homeroomTeacherId: input.homeroomTeacherId || null }
            : {}),
        },
      });
    });
    return this.detail(id);
  }
}
