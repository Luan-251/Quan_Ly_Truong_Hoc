import { Injectable } from '@nestjs/common';
import {
  DAY_OF_WEEK_LABELS,
  fromDateKey,
  toDateKey,
  type DateKey,
  type PeriodInfo,
  type SemesterInfo,
  type TimetableRange,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  SchoolContextService,
  teacherTitle,
  type CurrentYear,
} from '../../common/school/school-context.service';
import { resolveTimetable, type AdjustmentRef } from './resolve';

const subjectSelect = { id: true, code: true, name: true, shortName: true, color: true } as const;
const teacherSelect = { id: true, fullName: true, gender: true } as const;

/** Tiêu đề ngắn của một điều chỉnh lịch, VD "Nghỉ tiết 6–9", "Rút ngắn tiết 1–5 còn 35 phút" */
export function adjustmentTitle(a: {
  type: string;
  fromPeriod: number;
  toPeriod: number;
  shortenMinutes: number | null;
  activityName: string | null;
  shiftMinutes: number | null;
  sourceDayOfWeek: number | null;
}): string {
  const range =
    a.fromPeriod === a.toPeriod ? `tiết ${a.fromPeriod}` : `tiết ${a.fromPeriod}–${a.toPeriod}`;
  const shift = a.shiftMinutes ?? 0;
  switch (a.type) {
    case 'DAY_OFF':
      return `Nghỉ ${range}`;
    case 'SHORTEN':
      return `Rút ngắn ${range} còn ${a.shortenMinutes ?? 0} phút`;
    case 'MAKEUP':
      return `Dạy bù theo TKB ${DAY_OF_WEEK_LABELS[a.sourceDayOfWeek ?? 1] ?? ''}`;
    case 'ACTIVITY':
      return `${a.activityName ?? 'Hoạt động'} (${range})`;
    case 'RESCHEDULE':
      return `Dời giờ ${range} ${shift > 0 ? 'muộn' : 'sớm'} ${Math.abs(shift)} phút`;
    default:
      return 'Điều chỉnh lịch';
  }
}

export function yearPeriods(year: CurrentYear): PeriodInfo[] {
  return year.periods.map((p) => ({
    number: p.number,
    startTime: p.startTime,
    endTime: p.endTime,
    session: p.session,
  }));
}

export function yearSemesters(year: CurrentYear): SemesterInfo[] {
  return year.semesters.map((s) => ({
    id: s.id,
    name: s.name,
    order: s.order,
    startDate: toDateKey(s.startDate),
    endDate: toDateKey(s.endDate),
  }));
}

@Injectable()
export class TimetableService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** TKB cụ thể của một hoặc nhiều lớp trong khoảng ngày (lọc theo giáo viên nếu có). */
  async forClasses(
    classIds: string[],
    from: DateKey,
    to: DateKey,
    teacherId?: string,
  ): Promise<TimetableRange> {
    const year = await this.ctx.currentYear();
    const range = { gte: fromDateKey(from), lte: fromDateKey(to) };
    const semesterIds = year.semesters.map((s) => s.id);

    const classes = await this.prisma.class.findMany({
      where: { id: { in: classIds }, schoolYearId: year.id },
      select: { id: true, name: true, grade: true },
      orderBy: { name: 'asc' },
    });
    const ids = classes.map((c) => c.id);
    const grades = [...new Set(classes.map((c) => c.grade))];

    const [slots, overrides, exams, holidays, adjustments] = await Promise.all([
      this.prisma.timetableSlot.findMany({
        where: { classId: { in: ids }, semesterId: { in: semesterIds } },
        include: { subject: { select: subjectSelect }, teacher: { select: teacherSelect } },
      }),
      this.prisma.lessonOverride.findMany({
        where: { classId: { in: ids }, date: range },
        include: {
          subject: { select: { ...subjectSelect, defaultLesson: true } },
          teacher: { select: teacherSelect },
        },
      }),
      this.prisma.exam.findMany({
        where: {
          semesterId: { in: semesterIds },
          date: range,
          OR: [{ classId: { in: ids } }, { classId: null, grade: { in: grades } }],
        },
        include: { subject: { select: subjectSelect } },
      }),
      this.prisma.holiday.findMany({
        where: {
          schoolYearId: year.id,
          startDate: { lte: range.lte },
          endDate: { gte: range.gte },
        },
      }),
      this.prisma.scheduleAdjustment.findMany({ where: { date: range } }),
    ]);

    const periods = yearPeriods(year);
    const { days, lessons } = resolveTimetable({
      from,
      to,
      year: { startDate: toDateKey(year.startDate), endDate: toDateKey(year.endDate) },
      semesters: yearSemesters(year),
      periods,
      classes,
      teacherId,
      slots: slots.map((s) => ({
        classId: s.classId,
        semesterId: s.semesterId,
        dayOfWeek: s.dayOfWeek,
        periodNumber: s.periodNumber,
        subject: s.subject,
        teacherId: s.teacherId,
        teacherName: s.teacher ? teacherTitle(s.teacher) : null,
        room: s.room,
        lessonType: s.lessonType,
      })),
      overrides: overrides.map((o) => {
        const subject = o.subject
          ? {
              id: o.subject.id,
              code: o.subject.code,
              name: o.subject.name,
              shortName: o.subject.shortName,
              color: o.subject.color,
            }
          : null;
        return {
          classId: o.classId,
          date: toDateKey(o.date),
          periodNumber: o.periodNumber,
          status: o.status,
          subject,
          subjectDefaultLesson: o.subject?.defaultLesson ?? null,
          teacherId: o.teacherId,
          teacherName: o.teacher ? teacherTitle(o.teacher) : null,
          room: o.room,
          lessonType: o.lessonType,
          startTime: o.startTime,
          endTime: o.endTime,
          note: o.note,
          // Tiết "hoạt động" không có môn: tên hoạt động lưu trong ghi chú
          activityName: o.status === 'ACTIVITY' && !o.subject ? o.note : null,
        };
      }),
      exams: exams.map((e) => ({
        id: e.id,
        classId: e.classId,
        grade: e.grade,
        date: toDateKey(e.date),
        startTime: e.startTime,
        durationMinutes: e.durationMinutes,
        title: e.title,
        kind: e.kind,
        subject: e.subject,
        room: e.room,
      })),
      holidays: holidays.map((h) => ({
        name: h.name,
        startDate: toDateKey(h.startDate),
        endDate: toDateKey(h.endDate),
        type: h.type,
        scope: h.scope,
      })),
      adjustments: adjustments.map((a): AdjustmentRef => ({
        id: a.id,
        date: toDateKey(a.date),
        scope: a.scope,
        scopeGrade: a.scopeGrade,
        scopeClassId: a.scopeClassId,
        title: adjustmentTitle(a),
        reason: a.reason,
      })),
    });
    return { from, to, periods, days, lessons };
  }

  /** TKB của lớp mà học sinh đang học. */
  async forStudent(userId: string, from: DateKey, to: DateKey): Promise<TimetableRange> {
    const student = await this.ctx.requireStudent(userId);
    return this.forClasses([student.classId], from, to);
  }

  /** Lịch dạy của giáo viên (chỉ các tiết giáo viên đó dạy). */
  async forTeacher(userId: string, from: DateKey, to: DateKey): Promise<TimetableRange> {
    const teacher = await this.ctx.requireTeacher(userId);
    const year = await this.ctx.currentYear();
    const classIds = await this.ctx.teacherClassIds(teacher.id, year.id);
    return this.forClasses(classIds, from, to, teacher.id);
  }
}
