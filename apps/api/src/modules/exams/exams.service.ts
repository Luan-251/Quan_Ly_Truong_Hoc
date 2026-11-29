import { Injectable } from '@nestjs/common';
import { toDateKey, todayKey, type ExamItem, type ProctorItem } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';

const subjectSelect = { id: true, code: true, name: true, shortName: true, color: true } as const;

/** Tên gọi để xếp thứ tự trong sổ: theo tên (chữ cuối), rồi họ đệm */
const byVietnameseName = (a: string, b: string) => {
  const la = a.split(' ').at(-1) ?? a;
  const lb = b.split(' ').at(-1) ?? b;
  return la.localeCompare(lb, 'vi') || a.localeCompare(b, 'vi');
};

/**
 * Số báo danh:
 * - Kiểm tra tại lớp: "11A3-27" (lớp - số thứ tự trong sổ)
 * - Thi tập trung theo khối: "110327" (khối 11, lớp số 03, thứ tự 27)
 */
export function candidateNumber(className: string, position: number, classExam: boolean): string {
  if (classExam) return `${className}-${position}`;
  const grade = className.slice(0, 2);
  const classNo = className.replace(/^\d+[A-Z]+/, '').padStart(2, '0');
  return `${grade}${classNo}${String(position).padStart(2, '0')}`;
}

@Injectable()
export class ExamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Lịch thi & kiểm tra của học sinh đang đăng nhập (năm học hiện tại). */
  async forStudent(userId: string): Promise<ExamItem[]> {
    const student = await this.ctx.requireStudent(userId);
    const year = await this.ctx.currentYear();
    const today = todayKey();
    const [exams, classmates] = await Promise.all([
      this.prisma.exam.findMany({
        where: {
          semesterId: { in: year.semesters.map((s) => s.id) },
          OR: [{ classId: student.classId }, { classId: null, grade: student.class.grade }],
        },
        include: { subject: { select: subjectSelect } },
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      }),
      this.prisma.student.findMany({
        where: { classId: student.classId },
        select: { id: true, fullName: true },
      }),
    ]);
    const position =
      classmates
        .sort((a, b) => byVietnameseName(a.fullName, b.fullName))
        .findIndex((s) => s.id === student.id) + 1;

    // Điểm giữa kỳ / cuối kỳ của học sinh (để hiện ở tab "Đã thi")
    const grades = await this.prisma.grade.findMany({
      where: {
        studentId: student.id,
        type: { in: ['MIDTERM', 'FINAL'] },
        gradeSheet: { classId: student.classId },
      },
      select: {
        type: true,
        score: true,
        gradeSheet: { select: { subjectId: true, semesterId: true } },
      },
    });
    const scoreOf = (subjectId: string, semesterId: string, kind: string) =>
      grades
        .find(
          (g) =>
            g.gradeSheet.subjectId === subjectId &&
            g.gradeSheet.semesterId === semesterId &&
            g.type === kind,
        )
        ?.score.toNumber() ?? null;

    return exams.map((e) => {
      const date = toDateKey(e.date);
      const done = date < today;
      return {
        id: e.id,
        date,
        startTime: e.startTime,
        durationMinutes: e.durationMinutes,
        subject: e.subject,
        title: e.title,
        kind: e.kind,
        room: e.room,
        candidateNumber: candidateNumber(student.class.name, position, e.classId !== null),
        score: done && e.kind !== 'QUIZ' ? scoreOf(e.subjectId, e.semesterId, e.kind) : null,
        done,
      };
    });
  }

  /** Lịch coi thi của giáo viên đang đăng nhập (năm học hiện tại) */
  async proctoring(userId: string): Promise<ProctorItem[]> {
    const teacher = await this.ctx.requireTeacher(userId);
    const year = await this.ctx.currentYear();
    const today = todayKey();
    const rows = await this.prisma.examProctor.findMany({
      where: {
        teacherId: teacher.id,
        exam: { semesterId: { in: year.semesters.map((s) => s.id) } },
      },
      include: { exam: { include: { subject: true, class: { select: { name: true } } } } },
      orderBy: [{ exam: { date: 'asc' } }, { exam: { startTime: 'asc' } }],
    });
    return rows.map((p) => {
      const date = toDateKey(p.exam.date);
      return {
        id: p.id,
        examId: p.examId,
        date,
        startTime: p.exam.startTime,
        durationMinutes: p.exam.durationMinutes,
        title: p.exam.title,
        subjectName: p.exam.subject.name,
        scope: p.exam.class ? `Lớp ${p.exam.class.name}` : `Khối ${p.exam.grade ?? ''}`,
        room: p.room ?? p.exam.room,
        done: date < today,
      };
    });
  }
}
