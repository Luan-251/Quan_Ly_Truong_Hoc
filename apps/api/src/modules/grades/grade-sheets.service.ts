import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  calcSubjectAverage,
  type GradeImportPreview,
  type GradeSheetKey,
  type GradeSheetRow,
  type GradeSheetView,
  type SaveGradeSheetInput,
  type TeachingSheetSummary,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';
import type { RequestUser } from '../../common/types';
import { buildGradeWorkbook, fieldLabel, parseGradeWorkbook, type GradeField } from './grade-excel';
import { scoresOf } from './grade-report.service';

/** Số cột TX mặc định: môn ≥ 3 tiết/tuần có 4 cột, còn lại 3 cột */
export const defaultRegularColumns = (weeklyPeriods: number) => (weeklyPeriods >= 3 ? 4 : 3);

/** Sắp học sinh theo tên (chữ cuối) như sổ điểm */
export const byName = (a: { fullName: string }, b: { fullName: string }) =>
  (a.fullName.split(' ').at(-1) ?? '').localeCompare(b.fullName.split(' ').at(-1) ?? '', 'vi') ||
  a.fullName.localeCompare(b.fullName, 'vi');

/**
 * Bảng điểm (lớp × môn × học kỳ): xem, lưu nháp, nộp & khóa.
 * Giáo viên chỉ thao tác được bảng điểm của môn mình được phân công dạy ở lớp đó;
 * quản trị xem được mọi bảng điểm.
 */
@Injectable()
export class GradeSheetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Kiểm tra quyền + trả về thông tin lớp, môn, học kỳ, giáo viên phụ trách */
  async resolve(user: RequestUser, key: GradeSheetKey) {
    const year = await this.ctx.currentYear();
    const semester = year.semesters.find((s) => s.id === key.semesterId);
    if (!semester) throw new BadRequestException('Học kỳ không thuộc năm học hiện tại');
    const assignment = await this.prisma.teachingAssignment.findUnique({
      where: { classId_subjectId: { classId: key.classId, subjectId: key.subjectId } },
      include: {
        class: true,
        subject: true,
        teacher: { select: { id: true, fullName: true, gender: true } },
      },
    });
    if (!assignment || assignment.class.schoolYearId !== year.id) {
      throw new NotFoundException('Không có phân công giảng dạy cho lớp và môn này');
    }
    if (!assignment.subject.isScored) {
      throw new BadRequestException('Môn này đánh giá bằng nhận xét, không nhập điểm số');
    }
    if (user.role === 'TEACHER') {
      const teacher = await this.ctx.requireTeacher(user.id);
      if (assignment.teacherId !== teacher.id) {
        throw new ForbiddenException('Bạn không được phân công dạy môn này ở lớp này');
      }
    } else if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Không có quyền');
    }
    return { assignment, semester, year };
  }

  private findSheet(key: GradeSheetKey) {
    return this.prisma.gradeSheet.findUnique({
      where: {
        classId_subjectId_semesterId: {
          classId: key.classId,
          subjectId: key.subjectId,
          semesterId: key.semesterId,
        },
      },
      include: { grades: true },
    });
  }

  async view(user: RequestUser, key: GradeSheetKey): Promise<GradeSheetView> {
    const { assignment, semester, year } = await this.resolve(user, key);
    const [sheet, students] = await Promise.all([
      this.findSheet(key),
      this.prisma.student.findMany({
        where: { classId: key.classId },
        select: {
          id: true,
          code: true,
          fullName: true,
          user: { select: { avatarColor: true } },
        },
      }),
    ]);
    const regularColumns =
      sheet?.regularColumns ?? defaultRegularColumns(assignment.subject.weeklyPeriods);
    const rows: GradeSheetRow[] = students.sort(byName).map((s) => ({
      studentId: s.id,
      code: s.code,
      fullName: s.fullName,
      avatarColor: s.user.avatarColor,
      ...scoresOf(sheet?.grades ?? [], s.id, regularColumns),
    }));
    return {
      classId: assignment.classId,
      className: assignment.class.name,
      subject: {
        id: assignment.subject.id,
        code: assignment.subject.code,
        name: assignment.subject.name,
        shortName: assignment.subject.shortName,
        color: assignment.subject.color,
      },
      semester: { id: semester.id, name: semester.name, schoolYearName: year.name },
      teacherName: teacherTitle(assignment.teacher),
      status: sheet?.status ?? 'NONE',
      regularColumns,
      lockedAt: sheet?.lockedAt?.toISOString() ?? null,
      updatedAt: sheet?.updatedAt.toISOString() ?? null,
      rows,
    };
  }

  /**
   * Lưu nháp: ghi đè toàn bộ điểm của các học sinh được gửi lên.
   * Không cho lưu khi bảng điểm đã nộp / khóa.
   */
  async save(user: RequestUser, input: SaveGradeSheetInput): Promise<GradeSheetView> {
    const { assignment } = await this.resolve(user, input);
    const existing = await this.findSheet(input);
    if (existing && existing.status !== 'DRAFT') {
      throw new ConflictException('Bảng điểm đã nộp và khóa, không sửa được');
    }
    const regularColumns =
      input.regularColumns ??
      existing?.regularColumns ??
      defaultRegularColumns(assignment.subject.weeklyPeriods);
    const studentIds = new Set(
      (
        await this.prisma.student.findMany({
          where: { classId: input.classId },
          select: { id: true },
        })
      ).map((s) => s.id),
    );
    for (const r of input.rows) {
      if (!studentIds.has(r.studentId)) {
        throw new BadRequestException('Có học sinh không thuộc lớp này');
      }
      if (r.regular.length > regularColumns) {
        throw new BadRequestException(`Bảng điểm chỉ có ${regularColumns} cột TX`);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      const sheet =
        existing ??
        (await tx.gradeSheet.create({
          data: {
            classId: input.classId,
            subjectId: input.subjectId,
            semesterId: input.semesterId,
            teacherId: assignment.teacherId,
            regularColumns,
          },
          include: { grades: true },
        }));
      if (existing && existing.regularColumns !== regularColumns) {
        await tx.gradeSheet.update({ where: { id: sheet.id }, data: { regularColumns } });
      }
      const ids = input.rows.map((r) => r.studentId);
      await tx.grade.deleteMany({ where: { gradeSheetId: sheet.id, studentId: { in: ids } } });
      const data: Prisma.GradeCreateManyInput[] = [];
      for (const r of input.rows) {
        const push = (type: 'REGULAR' | 'MIDTERM' | 'FINAL', column: number, v: number | null) => {
          if (v !== null) {
            data.push({
              gradeSheetId: sheet.id,
              studentId: r.studentId,
              type,
              column,
              score: new Prisma.Decimal(v),
            });
          }
        };
        r.regular.forEach((v, i) => push('REGULAR', i + 1, v));
        push('MIDTERM', 1, r.midterm);
        push('FINAL', 1, r.final);
      }
      if (data.length) await tx.grade.createMany({ data });
      // Chạm updatedAt để biết lần lưu gần nhất
      await tx.gradeSheet.update({ where: { id: sheet.id }, data: { status: 'DRAFT' } });
    });
    return this.view(user, input);
  }

  /** Nộp & khóa: sau khi khóa giáo viên không tự sửa được nữa (quản trị mới mở khóa). */
  async submit(user: RequestUser, key: GradeSheetKey): Promise<GradeSheetView> {
    await this.resolve(user, key);
    const sheet = await this.findSheet(key);
    if (!sheet) throw new BadRequestException('Bảng điểm chưa có dữ liệu, hãy nhập và lưu trước');
    if (sheet.status !== 'DRAFT') throw new ConflictException('Bảng điểm đã được nộp');
    const now = new Date();
    await this.prisma.gradeSheet.update({
      where: { id: sheet.id },
      data: { status: 'LOCKED', submittedAt: now, lockedAt: now },
    });
    return this.view(user, key);
  }

  /** Quản trị mở khóa bảng điểm để giáo viên sửa lại */
  async unlock(user: RequestUser, key: GradeSheetKey): Promise<GradeSheetView> {
    if (user.role !== 'ADMIN') throw new ForbiddenException('Chỉ quản trị được mở khóa');
    const sheet = await this.findSheet(key);
    if (!sheet) throw new NotFoundException('Không tìm thấy bảng điểm');
    await this.prisma.gradeSheet.update({
      where: { id: sheet.id },
      data: { status: 'DRAFT', lockedAt: null, submittedAt: null },
    });
    return this.view(user, key);
  }

  /** Tóm tắt các bảng điểm giáo viên phụ trách trong một học kỳ (trang chủ, chọn lớp nhập điểm) */
  async teachingSummaries(user: RequestUser, semesterId: string): Promise<TeachingSheetSummary[]> {
    const teacher = await this.ctx.requireTeacher(user.id);
    const year = await this.ctx.currentYear();
    if (!year.semesters.some((s) => s.id === semesterId)) {
      throw new BadRequestException('Học kỳ không thuộc năm học hiện tại');
    }
    const assignments = await this.prisma.teachingAssignment.findMany({
      where: {
        teacherId: teacher.id,
        subject: { isScored: true },
        class: { schoolYearId: year.id },
      },
      include: {
        class: { include: { _count: { select: { students: true } } } },
        subject: true,
      },
      orderBy: [{ class: { name: 'asc' } }],
    });
    const sheets = await this.prisma.gradeSheet.findMany({
      where: {
        semesterId,
        OR: assignments.map((a) => ({ classId: a.classId, subjectId: a.subjectId })),
      },
      include: { grades: true },
    });
    return assignments.map((a) => {
      const sheet = sheets.find((s) => s.classId === a.classId && s.subjectId === a.subjectId);
      const cols = sheet?.regularColumns ?? defaultRegularColumns(a.subject.weeklyPeriods);
      const studentIds = [...new Set(sheet?.grades.map((g) => g.studentId) ?? [])];
      const scores = studentIds.map((sid) => scoresOf(sheet?.grades ?? [], sid, cols));
      const avgs = scores
        .map((sc) => calcSubjectAverage(sc)?.value)
        .filter((x): x is number => x !== undefined);
      const n = a.class._count.students;
      return {
        classId: a.classId,
        className: a.class.name,
        subject: {
          id: a.subject.id,
          code: a.subject.code,
          name: a.subject.name,
          shortName: a.subject.shortName,
          color: a.subject.color,
        },
        semesterId,
        status: sheet?.status ?? 'NONE',
        regularColumns: cols,
        studentCount: n,
        average: avgs.length ? avgs.reduce((x, y) => x + y, 0) / avgs.length : null,
        completeRegular: scores.filter((sc) => sc.regular.every((v) => v !== null)).length,
        missingMidterm: n - scores.filter((sc) => sc.midterm !== null).length,
        missingFinal: n - scores.filter((sc) => sc.final !== null).length,
      };
    });
  }

  /** File Excel bảng điểm (template = file mẫu chỉ có mã + tên học sinh) */
  async exportExcel(user: RequestUser, key: GradeSheetKey, template: boolean) {
    const view = await this.view(user, key);
    const buffer = await buildGradeWorkbook(view, template);
    const name = `${template ? 'Mau-' : ''}BangDiem-${view.className}-${view.subject.code}-HK${
      view.semester.name.endsWith('II') ? 2 : 1
    }.xlsx`;
    return { buffer, name };
  }

  /**
   * Nhập điểm từ Excel.
   * - apply = false: chỉ kiểm tra và trả về bản xem trước (không ghi gì)
   * - apply = true : kiểm tra lại toàn bộ; nếu không có lỗi mới ghi vào CSDL
   * - emptyMode: ô trống thì "keep" giữ nguyên điểm cũ, "clear" xóa điểm
   */
  async importExcel(
    user: RequestUser,
    key: GradeSheetKey,
    buffer: Buffer,
    emptyMode: 'keep' | 'clear',
    apply: boolean,
  ): Promise<GradeImportPreview> {
    const view = await this.view(user, key);
    if (view.status === 'LOCKED' || view.status === 'SUBMITTED') {
      throw new ConflictException('Bảng điểm đã khóa, không nhập được');
    }
    let parsed;
    try {
      parsed = await parseGradeWorkbook(buffer, view.regularColumns);
    } catch (e) {
      throw new BadRequestException((e as Error).message);
    }
    const byCode = new Map(view.rows.map((r) => [r.code.toUpperCase(), r]));
    const seen = new Map<string, number[]>();
    for (const r of parsed.rows) seen.set(r.code, [...(seen.get(r.code) ?? []), r.rowNumber]);
    const duplicateCodes = [...seen.entries()]
      .filter(([, rows]) => rows.length > 1)
      .map(([code, rows]) => ({ code, rows }));
    const unknownCodes = parsed.rows
      .filter((r) => !byCode.has(r.code))
      .map((r) => ({ row: r.rowNumber, code: r.code }));

    const get = (row: GradeSheetRow, f: GradeField) =>
      f.kind === 'regular' ? (row.regular[f.index] ?? null) : row[f.kind];
    const nextRows = new Map<string, GradeSheetRow>();
    const changes: GradeImportPreview['changes'] = [];
    const used = new Set<string>();
    for (const r of parsed.rows) {
      const cur = byCode.get(r.code);
      // Mã không thuộc lớp → bỏ qua dòng; mã trùng → chỉ lấy dòng xuất hiện đầu tiên
      if (!cur || used.has(r.code)) continue;
      used.add(r.code);
      const next: GradeSheetRow = { ...cur, regular: [...cur.regular] };
      const items: GradeImportPreview['changes'][number]['items'] = [];
      for (const v of r.values) {
        if (v.blank && emptyMode === 'keep') continue;
        const from = get(cur, v.field);
        if (from === v.value) continue;
        if (v.field.kind === 'regular') next.regular[v.field.index] = v.value;
        else next[v.field.kind] = v.value;
        items.push({ column: fieldLabel(v.field), from, to: v.value });
      }
      if (items.length) {
        nextRows.set(cur.studentId, next);
        changes.push({ studentId: cur.studentId, code: cur.code, fullName: cur.fullName, items });
      }
    }
    const inFile = new Set(parsed.rows.map((r) => r.code));
    const preview: GradeImportPreview = {
      totalRows: parsed.rows.length,
      matched: parsed.rows.filter((r) => byCode.has(r.code)).length,
      changeCount: changes.reduce((n, c) => n + c.items.length, 0),
      errors: parsed.errors,
      unknownCodes,
      duplicateCodes,
      missingStudents: view.rows
        .filter((r) => !inFile.has(r.code.toUpperCase()))
        .map((r) => ({ code: r.code, fullName: r.fullName })),
      changes,
      // Ô lỗi / dòng sai mã được BỎ QUA (giống bản mẫu); chỉ chặn khi không có gì để nhập
      blocked: changes.length === 0,
      applied: false,
    };
    if (!apply) return preview;
    if (preview.blocked) throw new BadRequestException('Không có điểm nào cần thay đổi');
    if (nextRows.size) {
      await this.save(user, {
        ...key,
        regularColumns: view.regularColumns,
        rows: [...nextRows.values()].map((r) => ({
          studentId: r.studentId,
          regular: r.regular,
          midterm: r.midterm,
          final: r.final,
        })),
      });
    }
    return { ...preview, applied: true };
  }

  /** (Quản trị) Các bảng điểm đã nộp / khóa của năm học hiện tại */
  async lockedSheets() {
    const year = await this.ctx.currentYear();
    const rows = await this.prisma.gradeSheet.findMany({
      where: {
        status: { in: ['LOCKED', 'SUBMITTED'] },
        semesterId: { in: year.semesters.map((s) => s.id) },
      },
      include: {
        class: { select: { name: true } },
        subject: { select: { name: true } },
        semester: { select: { name: true } },
        teacher: { select: { fullName: true, gender: true } },
      },
      orderBy: { lockedAt: 'desc' },
    });
    return rows.map((r) => ({
      classId: r.classId,
      subjectId: r.subjectId,
      semesterId: r.semesterId,
      className: r.class.name,
      subjectName: r.subject.name,
      semesterName: r.semester.name,
      teacherName: teacherTitle(r.teacher),
      lockedAt: r.lockedAt?.toISOString() ?? null,
    }));
  }
}
