import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  DAY_OF_WEEK_LABELS,
  formatDateKey,
  fromDateKey,
  isoDayOfWeek,
  toDateKey,
  todayKey,
  type AdjustmentInput,
  type AdjustmentItem,
  type AdjustmentPreview,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';
import { TimetableService, adjustmentTitle, yearPeriods } from '../timetable/timetable.service';
import { adjustmentTitleOf, planAdjustment } from './plan-adjustment';

const scopeLabel = (a: {
  scope: string;
  scopeGrade: number | null;
  scopeClass?: { name: string } | null;
}) =>
  a.scope === 'SCHOOL'
    ? 'Toàn trường'
    : a.scope === 'GRADE'
      ? `Khối ${a.scopeGrade}`
      : `Lớp ${a.scopeClass?.name ?? ''}`;

/**
 * Điều chỉnh lịch theo ngày (PROMPT mục 7).
 * Áp dụng = ghi các LessonOverride gắn adjustmentId; xóa điều chỉnh = xóa các override đó
 * và khôi phục thay đổi thủ công đã bị ghi đè (lưu ở cột `previous`).
 */
@Injectable()
export class AdjustmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
    private readonly timetable: TimetableService,
  ) {}

  private async scopeClasses(input: AdjustmentInput) {
    const year = await this.ctx.currentYear();
    const where: Prisma.ClassWhereInput =
      input.scope === 'SCHOOL'
        ? {}
        : input.scope === 'GRADE'
          ? { grade: input.scopeGrade ?? -1 }
          : { id: input.scopeClassId ?? '-' };
    const rows = await this.prisma.class.findMany({
      where: { ...where, schoolYearId: year.id },
      select: { id: true, name: true, grade: true, _count: { select: { students: true } } },
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    });
    rows.sort(
      (a, b) =>
        a.grade - b.grade ||
        Number(a.name.replace(/^\d+[A-Z]+/, '')) - Number(b.name.replace(/^\d+[A-Z]+/, '')),
    );
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      grade: c.grade,
      studentCount: c._count.students,
    }));
  }

  /** Dựng ngữ cảnh rồi lập kế hoạch (dùng cho cả xem trước và áp dụng) */
  private async plan(input: AdjustmentInput) {
    const year = await this.ctx.currentYear();
    const classes = await this.scopeClasses(input);
    const ids = classes.map((c) => c.id);
    const date = fromDateKey(input.date);
    const sem = year.semesters.find(
      (s) => toDateKey(s.startDate) <= input.date && input.date <= toDateKey(s.endDate),
    );
    const [day, sourceSlots, existing] = await Promise.all([
      ids.length ? this.timetable.forClasses(ids, input.date, input.date) : null,
      input.type === 'MAKEUP' && input.sourceDayOfWeek && sem
        ? this.prisma.timetableSlot.findMany({
            where: { classId: { in: ids }, semesterId: sem.id, dayOfWeek: input.sourceDayOfWeek },
            include: { subject: { select: { name: true } } },
          })
        : [],
      this.prisma.scheduleAdjustment.findMany({
        where: { date },
        include: { overrides: { select: { classId: true } } },
      }),
    ]);
    const planned = planAdjustment(input, {
      today: todayKey(),
      year: { startDate: toDateKey(year.startDate), endDate: toDateKey(year.endDate) },
      semesters: year.semesters.map((s) => ({
        name: s.name,
        startDate: toDateKey(s.startDate),
        endDate: toDateKey(s.endDate),
      })),
      periods: yearPeriods(year),
      classes,
      lessons: day?.lessons ?? [],
      holidayName: day?.days[0]?.holiday?.name ?? null,
      sourceSlots: sourceSlots.map((s) => ({
        classId: s.classId,
        periodNumber: s.periodNumber,
        subjectId: s.subjectId,
        subjectName: s.subject.name,
        teacherId: s.teacherId,
        room: s.room,
      })),
      existing: existing.map((a) => ({
        title: `${adjustmentTitle(a)} · ${scopeLabel({ ...a, scopeClass: null })}`,
        classIds:
          a.scope === 'SCHOOL'
            ? ids
            : a.scope === 'GRADE'
              ? classes.filter((c) => c.grade === a.scopeGrade).map((c) => c.id)
              : [a.scopeClassId ?? ''],
        fromPeriod: a.fromPeriod,
        toPeriod: a.toPeriod,
      })),
    });
    return { planned, classes };
  }

  async preview(input: AdjustmentInput): Promise<AdjustmentPreview> {
    const { planned } = await this.plan(input);
    const { overrides: _o, ...preview } = planned;
    return preview;
  }

  async apply(
    adminUserId: string,
    input: AdjustmentInput,
  ): Promise<AdjustmentPreview & { id: string }> {
    const { planned, classes } = await this.plan(input);
    if (planned.errors.length) throw new BadRequestException(planned.errors[0]);
    if (!planned.overrides.length) throw new BadRequestException('Không có tiết nào bị thay đổi');
    const date = fromDateKey(input.date);
    const adj = await this.prisma.$transaction(async (tx) => {
      const a = await tx.scheduleAdjustment.create({
        data: {
          date,
          scope: input.scope,
          scopeGrade: input.scope === 'GRADE' ? (input.scopeGrade ?? null) : null,
          scopeClassId: input.scope === 'CLASS' ? (input.scopeClassId ?? null) : null,
          fromPeriod: input.fromPeriod,
          toPeriod: input.toPeriod,
          type: input.type,
          shortenMinutes: input.shortenMinutes ?? null,
          sourceDayOfWeek: input.sourceDayOfWeek ?? null,
          activityName: input.activityName ?? null,
          shiftMinutes: input.shiftMinutes ?? null,
          reason: input.reason,
          responsible: input.responsible,
          createdById: adminUserId,
        },
      });
      const existing = await tx.lessonOverride.findMany({
        where: { date, classId: { in: [...new Set(planned.overrides.map((o) => o.classId))] } },
      });
      for (const o of planned.overrides) {
        const old = existing.find(
          (e) => e.classId === o.classId && e.periodNumber === o.periodNumber,
        );
        // Giữ lại thay đổi thủ công cũ để khôi phục khi xóa điều chỉnh
        const previous = old
          ? {
              status: old.status,
              subjectId: old.subjectId,
              teacherId: old.teacherId,
              room: old.room,
              lessonType: old.lessonType,
              startTime: old.startTime,
              endTime: old.endTime,
              note: old.note,
              createdById: old.createdById,
            }
          : undefined;
        if (old) await tx.lessonOverride.delete({ where: { id: old.id } });
        await tx.lessonOverride.create({
          data: {
            classId: o.classId,
            date,
            periodNumber: o.periodNumber,
            status: o.status,
            subjectId: o.subjectId,
            teacherId: o.teacherId,
            room: o.room,
            startTime: o.startTime,
            endTime: o.endTime,
            note: o.note,
            adjustmentId: a.id,
            createdById: adminUserId,
            ...(previous ? { previous: previous as Prisma.InputJsonValue } : {}),
          },
        });
      }
      return a;
    });

    // Gửi nhắc nhở cho học sinh các lớp bị ảnh hưởng (không gửi nếu ngày đã qua)
    if (input.notify && input.date >= todayKey()) {
      const affected = classes.filter((c) => planned.overrides.some((o) => o.classId === c.id));
      const students = await this.prisma.student.findMany({
        where: { classId: { in: affected.map((c) => c.id) } },
        select: { userId: true, classId: true },
      });
      const when = `${DAY_OF_WEEK_LABELS[isoDayOfWeek(input.date)]} ${formatDateKey(input.date)}`;
      await this.prisma.$transaction(
        affected.map((c) =>
          this.prisma.reminder.create({
            data: {
              title: `Điều chỉnh lịch ${when}: ${adjustmentTitleOf(input)}`,
              body: `Tiết ${input.fromPeriod}–${input.toPeriod}. ${input.reason} (Phụ trách: ${input.responsible})`,
              type: 'NOTICE',
              senderId: adminUserId,
              classId: c.id,
              recipients: {
                createMany: {
                  data: students
                    .filter((s) => s.classId === c.id)
                    .map((s) => ({ userId: s.userId })),
                },
              },
            },
          }),
        ),
      );
    }
    const { overrides: _o, ...preview } = planned;
    return { ...preview, id: adj.id };
  }

  async list(): Promise<AdjustmentItem[]> {
    const year = await this.ctx.currentYear();
    const rows = await this.prisma.scheduleAdjustment.findMany({
      where: { date: { gte: year.startDate, lte: year.endDate } },
      include: { scopeClass: { select: { name: true } }, _count: { select: { overrides: true } } },
      orderBy: { date: 'asc' },
    });
    return rows.map((a) => ({
      id: a.id,
      date: toDateKey(a.date),
      title: adjustmentTitle(a),
      scopeLabel: scopeLabel(a),
      periodLabel:
        a.fromPeriod === 1 && a.toPeriod === 9 ? 'Cả ngày' : `Tiết ${a.fromPeriod}–${a.toPeriod}`,
      reason: a.reason,
      responsible: a.responsible,
      lessonCount: a._count.overrides,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  /** Xóa điều chỉnh → TKB trở về như trước (kể cả thay đổi thủ công bị ghi đè) */
  async remove(id: string) {
    const a = await this.prisma.scheduleAdjustment.findUnique({
      where: { id },
      include: { overrides: true },
    });
    if (!a) throw new NotFoundException('Không tìm thấy điều chỉnh');
    await this.prisma.$transaction(async (tx) => {
      await tx.scheduleAdjustment.delete({ where: { id } }); // các override bị xóa theo (cascade)
      for (const o of a.overrides) {
        if (!o.previous) continue;
        const p = o.previous as Record<string, string | null>;
        await tx.lessonOverride.create({
          data: {
            classId: o.classId,
            date: o.date,
            periodNumber: o.periodNumber,
            status: p.status as Prisma.LessonOverrideCreateInput['status'],
            subjectId: p.subjectId ?? null,
            teacherId: p.teacherId ?? null,
            room: p.room ?? null,
            lessonType: (p.lessonType ?? null) as Prisma.LessonOverrideCreateInput['lessonType'],
            startTime: p.startTime ?? null,
            endTime: p.endTime ?? null,
            note: p.note ?? null,
            createdById: p.createdById ?? null,
          },
        });
      }
    });
    return { ok: true, restored: a.overrides.length };
  }
}
