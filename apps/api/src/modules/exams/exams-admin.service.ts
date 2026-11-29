import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  fromDateKey,
  isoDayOfWeek,
  toDateKey,
  type AdminExamRow,
  type ExamInput,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';

/** Quản trị lịch thi: thêm / sửa / xóa buổi thi, phân công coi thi */
@Injectable()
export class ExamsAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  async list(grade?: number): Promise<AdminExamRow[]> {
    const year = await this.ctx.currentYear();
    const rows = await this.prisma.exam.findMany({
      where: {
        semesterId: { in: year.semesters.map((s) => s.id) },
        ...(grade ? { OR: [{ grade }, { class: { grade } }] } : {}),
      },
      include: {
        semester: { select: { name: true } },
        subject: { select: { name: true } },
        class: { select: { name: true } },
        proctors: { include: { teacher: { select: { id: true, fullName: true, gender: true } } } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
    return rows.map((e) => ({
      id: e.id,
      semesterName: e.semester.name,
      subjectId: e.subjectId,
      subjectName: e.subject.name,
      classId: e.classId,
      className: e.class?.name ?? null,
      grade: e.grade,
      kind: e.kind,
      title: e.title,
      date: toDateKey(e.date),
      startTime: e.startTime,
      durationMinutes: e.durationMinutes,
      room: e.room,
      proctors: e.proctors.map((p) => ({ teacherId: p.teacher.id, name: teacherTitle(p.teacher) })),
    }));
  }

  /** Kiểm tra ngày thi: thuộc học kỳ năm nay, không Chủ nhật, không trùng ngày nghỉ */
  private async validate(input: ExamInput) {
    const year = await this.ctx.currentYear();
    const sem = year.semesters.find(
      (s) => toDateKey(s.startDate) <= input.date && input.date <= toDateKey(s.endDate),
    );
    if (!sem) throw new BadRequestException('Ngày thi không thuộc học kỳ nào của năm học');
    if (isoDayOfWeek(input.date) === 7)
      throw new BadRequestException('Không xếp lịch thi vào Chủ nhật');
    const holiday = await this.prisma.holiday.findFirst({
      where: {
        schoolYearId: year.id,
        type: 'HOLIDAY',
        startDate: { lte: fromDateKey(input.date) },
        endDate: { gte: fromDateKey(input.date) },
      },
    });
    if (holiday) throw new BadRequestException(`Trùng ngày nghỉ: ${holiday.name}`);
    if (input.classId) {
      const cls = await this.prisma.class.findFirst({
        where: { id: input.classId, schoolYearId: year.id },
      });
      if (!cls) throw new BadRequestException('Lớp không thuộc năm học hiện tại');
    }
    return sem;
  }

  private data(input: ExamInput, semesterId: string) {
    return {
      semesterId,
      subjectId: input.subjectId,
      classId: input.classId || null,
      grade: input.classId ? null : (input.grade ?? null),
      kind: input.kind,
      title: input.title,
      date: fromDateKey(input.date),
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      room: input.room ?? null,
    };
  }

  async create(input: ExamInput) {
    const sem = await this.validate(input);
    const e = await this.prisma.exam.create({ data: this.data(input, sem.id) });
    return (await this.list()).find((x) => x.id === e.id);
  }

  async update(id: string, input: ExamInput) {
    if (!(await this.prisma.exam.findUnique({ where: { id } }))) {
      throw new NotFoundException('Không tìm thấy buổi thi');
    }
    const sem = await this.validate(input);
    await this.prisma.exam.update({ where: { id }, data: this.data(input, sem.id) });
    return (await this.list()).find((x) => x.id === id);
  }

  async remove(id: string) {
    if (!(await this.prisma.exam.findUnique({ where: { id } }))) {
      throw new NotFoundException('Không tìm thấy buổi thi');
    }
    await this.prisma.exam.delete({ where: { id } });
    return { ok: true };
  }

  /** Phân công giám thị (thay toàn bộ danh sách) */
  async setProctors(id: string, teacherIds: string[]) {
    const exam = await this.prisma.exam.findUnique({ where: { id } });
    if (!exam) throw new NotFoundException('Không tìm thấy buổi thi');
    await this.prisma.$transaction([
      this.prisma.examProctor.deleteMany({ where: { examId: id } }),
      this.prisma.examProctor.createMany({
        data: [...new Set(teacherIds)].map((teacherId) => ({
          examId: id,
          teacherId,
          room: exam.room,
        })),
      }),
    ]);
    return (await this.list()).find((x) => x.id === id);
  }
}
