import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  calcSubjectAverage,
  calcYearAverage,
  classifyAcademic,
  toDateKey,
  todayKey,
  type GradeReport,
  type Rating,
  type RemarkResult,
  type SemesterOption,
  type SubjectGradeRow,
  type SubjectYearRow,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { teacherTitle } from '../../common/school/school-context.service';

/** "2026–2027" → "2026 – 2027" (cách hiển thị trên giao diện) */
const spaced = (yearName: string) => yearName.replace('–', ' – ');
const semShort = (order: number) => (order === 1 ? 'HK1' : 'HK2');

const subjectSelect = { id: true, code: true, name: true, shortName: true, color: true } as const;

type GradeRow = { studentId: string; type: string; column: number; score: { toNumber(): number } };

/** Gom điểm của một học sinh trong một bảng điểm → TX/GK/CK. */
export function scoresOf(grades: GradeRow[], studentId: string, regularColumns: number) {
  const mine = grades.filter((g) => g.studentId === studentId);
  const regular: (number | null)[] = Array.from({ length: regularColumns }, () => null);
  let midterm: number | null = null;
  let final: number | null = null;
  for (const g of mine) {
    const v = g.score.toNumber();
    if (g.type === 'REGULAR' && g.column >= 1 && g.column <= regularColumns)
      regular[g.column - 1] = v;
    if (g.type === 'MIDTERM') midterm = v;
    if (g.type === 'FINAL') final = v;
  }
  return { regular, midterm, final };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/**
 * Báo cáo kết quả học tập của học sinh theo học kỳ / cả năm.
 * Học sinh chỉ xem được báo cáo của chính mình (studentId lấy từ token ở controller).
 */
@Injectable()
export class GradeReportService {
  constructor(private readonly prisma: PrismaService) {}

  /** Các học kỳ có thể chọn (mới nhất trước), gồm cả năm học trước và "Cả năm" của năm đã kết thúc. */
  async options(studentId: string): Promise<SemesterOption[]> {
    const today = todayKey();
    const sheets = await this.prisma.gradeSheet.findMany({
      where: { grades: { some: { studentId } } },
      select: {
        semester: { include: { schoolYear: true } },
        class: { select: { name: true } },
      },
      distinct: ['semesterId'],
    });
    // Học kỳ hiện tại đã bắt đầu nhưng chưa có điểm vẫn được chọn
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { class: { select: { name: true, schoolYear: { include: { semesters: true } } } } },
    });
    const rows = sheets.map((s) => ({ semester: s.semester, className: s.class.name }));
    for (const sem of student?.class.schoolYear.semesters ?? []) {
      if (toDateKey(sem.startDate) <= today && !rows.some((r) => r.semester.id === sem.id)) {
        rows.push({
          semester: { ...sem, schoolYear: student!.class.schoolYear },
          className: student!.class.name,
        });
      }
    }
    rows.sort((a, b) => (a.semester.startDate < b.semester.startDate ? 1 : -1));

    const out: SemesterOption[] = rows.map((r) => ({
      key: r.semester.id,
      label: `${semShort(r.semester.order)} (${spaced(r.semester.schoolYear.name)})`,
      schoolYearName: r.semester.schoolYear.name,
      className: r.className,
      isCurrent: r.semester.schoolYear.isCurrent,
      kind: 'SEMESTER',
    }));
    // "Cả năm" cho năm học đã có đủ 2 học kỳ và không phải năm hiện tại
    const years = new Map<string, (typeof rows)[number][]>();
    for (const r of rows)
      years.set(r.semester.schoolYearId, [...(years.get(r.semester.schoolYearId) ?? []), r]);
    for (const [yearId, list] of years) {
      const first = list[0]!;
      if (list.length === 2 && !first.semester.schoolYear.isCurrent) {
        out.push({
          key: `year:${yearId}`,
          label: `Cả năm (${spaced(first.semester.schoolYear.name)})`,
          schoolYearName: first.semester.schoolYear.name,
          className: first.className,
          isCurrent: false,
          kind: 'YEAR',
        });
      }
    }
    return out;
  }

  /** Báo cáo theo khóa lựa chọn (id học kỳ hoặc "year:<id>"); không truyền = học kỳ mới nhất. */
  async report(studentId: string, key?: string): Promise<GradeReport> {
    const options = await this.options(studentId);
    const option = key ? options.find((o) => o.key === key) : options[0];
    if (!option) {
      if (key) throw new BadRequestException('Học kỳ không hợp lệ');
      throw new NotFoundException('Chưa có dữ liệu học kỳ');
    }
    return option.kind === 'YEAR'
      ? this.yearReport(studentId, option)
      : this.semesterReport(studentId, option);
  }

  /** Điểm từng môn của một học sinh trong một học kỳ + TB các học sinh cùng lớp (để xếp thứ). */
  private async semesterData(studentId: string, semesterId: string) {
    // Lớp của học sinh trong học kỳ đó (có thể là lớp năm trước)
    const own = await this.prisma.gradeSheet.findFirst({
      where: { semesterId, grades: { some: { studentId } } },
      select: { classId: true },
    });
    const student = await this.prisma.student.findUniqueOrThrow({
      where: { id: studentId },
      select: { classId: true },
    });
    const classId = own?.classId ?? student.classId;
    const sheets = await this.prisma.gradeSheet.findMany({
      where: { semesterId, classId },
      include: {
        subject: { select: subjectSelect },
        teacher: { select: { fullName: true, gender: true } },
        grades: { select: { studentId: true, type: true, column: true, score: true } },
      },
      orderBy: { subject: { sortOrder: 'asc' } },
    });
    const semester = await this.prisma.semester.findUniqueOrThrow({
      where: { id: semesterId },
      include: { schoolYear: true },
    });
    const cls = await this.prisma.class.findUniqueOrThrow({
      where: { id: classId },
      select: { name: true, homeroomTeacher: { select: { fullName: true, gender: true } } },
    });

    const rowsOf = (sid: string): SubjectGradeRow[] =>
      sheets.map((sh) => {
        const sc = scoresOf(sh.grades, sid, sh.regularColumns);
        const avg = calcSubjectAverage(sc);
        return {
          subject: sh.subject,
          teacherName: teacherTitle(sh.teacher),
          ...sc,
          average: avg?.value ?? null,
          provisional: avg?.provisional ?? true,
        };
      });
    const classmates = [...new Set(sheets.flatMap((s) => s.grades.map((g) => g.studentId)))];
    return { sheets, rowsOf, classmates, semester, cls };
  }

  private async evaluation(studentId: string, semesterId: string) {
    return this.prisma.studentEvaluation.findUnique({
      where: { studentId_semesterId: { studentId, semesterId } },
    });
  }

  /** Kết quả các môn đánh giá bằng nhận xét (mã môn → PASS/FAIL) → tên môn. */
  private async remarksOf(remarks: unknown): Promise<GradeReport['remarks']> {
    if (!remarks || typeof remarks !== 'object') return [];
    const entries = Object.entries(remarks as Record<string, string>);
    const subjects = await this.prisma.subject.findMany({
      where: { code: { in: entries.map(([k]) => k) } },
      select: { code: true, name: true },
    });
    return entries.map(([code, v]) => ({
      subjectName: subjects.find((s) => s.code === code)?.name ?? code,
      result: v === 'FAIL' ? 'FAIL' : 'PASS',
    }));
  }

  private async semesterReport(studentId: string, option: SemesterOption): Promise<GradeReport> {
    const { rowsOf, classmates, semester, cls } = await this.semesterData(studentId, option.key);
    const rows = rowsOf(studentId);
    const evaluation = await this.evaluation(studentId, option.key);
    const remarks = await this.remarksOf(evaluation?.remarks);
    const avgs = rows.map((r) => r.average).filter((x): x is number => x !== null);
    const provisional = rows.some((r) => r.provisional);
    const average = mean(avgs);

    // Xếp thứ trong lớp: chỉ khi đã có đủ điểm cuối kỳ
    let rank: GradeReport['rank'] = null;
    if (!provisional && average !== null) {
      const all = classmates
        .map((sid) => mean(rowsOf(sid).flatMap((r) => (r.average === null ? [] : [r.average]))))
        .filter((x): x is number => x !== null);
      rank = { position: all.filter((x) => x > average + 1e-9).length + 1, total: all.length };
    }

    return {
      option,
      className: cls.name,
      provisional,
      average,
      academic: classifyAcademic(
        avgs,
        remarks.map((r) => r.result as RemarkResult),
      ),
      conduct: (evaluation?.conduct as Rating | undefined) ?? null,
      rank,
      homeroomComment: evaluation?.homeroomComment
        ? {
            teacherName: cls.homeroomTeacher ? teacherTitle(cls.homeroomTeacher) : null,
            text: evaluation.homeroomComment,
          }
        : null,
      remarks,
      semesterRows: rows,
      yearRows: [],
      officialAfter: provisional ? toDateKey(semester.endDate) : null,
    };
  }

  private async yearReport(studentId: string, option: SemesterOption): Promise<GradeReport> {
    const yearId = option.key.slice('year:'.length);
    const semesters = await this.prisma.semester.findMany({
      where: { schoolYearId: yearId },
      orderBy: { order: 'asc' },
    });
    const [s1, s2] = semesters;
    if (!s1 || !s2) throw new NotFoundException('Năm học chưa đủ 2 học kỳ');
    const d1 = await this.semesterData(studentId, s1.id);
    const d2 = await this.semesterData(studentId, s2.id);

    const yearRowsOf = (sid: string): SubjectYearRow[] => {
      const r1 = d1.rowsOf(sid);
      const r2 = d2.rowsOf(sid);
      const subjects = [...new Map([...r1, ...r2].map((r) => [r.subject.id, r.subject])).values()];
      return subjects.map((subject) => {
        const hk1 = r1.find((r) => r.subject.id === subject.id)?.average ?? null;
        const hk2 = r2.find((r) => r.subject.id === subject.id)?.average ?? null;
        return { subject, hk1, hk2, year: calcYearAverage(hk1, hk2) };
      });
    };
    const rows = yearRowsOf(studentId);
    const avgs = rows.map((r) => r.year).filter((x): x is number => x !== null);
    const average = mean(avgs);
    const evaluation = await this.evaluation(studentId, s2.id);
    const remarks = await this.remarksOf(evaluation?.remarks);
    const classmates = [...new Set([...d1.classmates, ...d2.classmates])];
    const all = classmates
      .map((sid) => mean(yearRowsOf(sid).flatMap((r) => (r.year === null ? [] : [r.year]))))
      .filter((x): x is number => x !== null);

    return {
      option,
      className: d2.cls.name,
      provisional: false,
      average,
      academic: classifyAcademic(
        avgs,
        remarks.map((r) => r.result as RemarkResult),
      ),
      conduct: (evaluation?.conduct as Rating | undefined) ?? null,
      rank:
        average === null
          ? null
          : { position: all.filter((x) => x > average + 1e-9).length + 1, total: all.length },
      homeroomComment: evaluation?.homeroomComment
        ? {
            teacherName: d2.cls.homeroomTeacher ? teacherTitle(d2.cls.homeroomTeacher) : null,
            text: evaluation.homeroomComment,
          }
        : null,
      remarks,
      semesterRows: [],
      yearRows: rows,
      officialAfter: null,
    };
  }
}
