import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DAY_OF_WEEK_LABELS,
  addDays,
  formatDateKey,
  fromDateKey,
  isoDayOfWeek,
  toDateKey,
  type LessonEditInput,
  type LessonResetInput,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';
import { TimetableService } from './timetable.service';

/**
 * Quản trị sửa tiết học theo NGÀY (không đổi TKB chuẩn):
 * đổi môn / phòng, đổi tiết, dạy bù, dời sang ô khác, hủy, kèm ghi chú.
 * Lưu trong bảng LessonOverride; "Khôi phục" = xóa bản ghi thay đổi.
 */
@Injectable()
export class LessonOverridesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
    private readonly timetable: TimetableService,
  ) {}

  /** Các ngày áp dụng: ngày đã chọn + cùng thứ các tuần sau, không vượt quá học kỳ */
  private async datesFor(date: string, weeks: number): Promise<string[]> {
    const year = await this.ctx.currentYear();
    const sem = year.semesters.find(
      (s) => toDateKey(s.startDate) <= date && date <= toDateKey(s.endDate),
    );
    if (!sem) throw new BadRequestException('Ngày không thuộc học kỳ nào của năm học');
    const end = toDateKey(sem.endDate);
    return Array.from({ length: weeks }, (_, i) => addDays(date, 7 * i)).filter((d) => d <= end);
  }

  private async teacherOf(classId: string, subjectId: string | null | undefined) {
    if (!subjectId) return null;
    const a = await this.prisma.teachingAssignment.findUnique({
      where: { classId_subjectId: { classId, subjectId } },
      include: { teacher: { select: { id: true, userId: true } } },
    });
    return a?.teacher ?? null;
  }

  async edit(adminUserId: string, input: LessonEditInput) {
    const year = await this.ctx.currentYear();
    const cls = await this.prisma.class.findFirst({
      where: { id: input.classId, schoolYearId: year.id },
    });
    if (!cls) throw new NotFoundException('Không tìm thấy lớp');
    if (isoDayOfWeek(input.date) === 7)
      throw new BadRequestException('Không xếp tiết vào Chủ nhật');
    const moving =
      (input.moveToDate && input.moveToDate !== input.date) ||
      (input.moveToPeriod && input.moveToPeriod !== input.periodNumber);
    const toDate = input.moveToDate ?? input.date;
    const toPeriod = input.moveToPeriod ?? input.periodNumber;
    if (moving && isoDayOfWeek(toDate) === 7)
      throw new BadRequestException('Không dời vào Chủ nhật');
    const shift = moving
      ? Math.round((fromDateKey(toDate).getTime() - fromDateKey(input.date).getTime()) / 86_400_000)
      : 0;
    const dates = await this.datesFor(input.date, input.weeks);
    const teacher = await this.teacherOf(input.classId, input.subjectId);

    for (const date of dates) {
      const day = await this.timetable.forClasses(
        [input.classId],
        date,
        addDays(date, Math.max(0, shift)),
      );
      const base = day.lessons.find(
        (l) => l.date === date && l.periodNumber === input.periodNumber,
      );
      const key = (d: string, p: number) => ({
        classId_date_periodNumber: {
          classId: input.classId,
          date: fromDateKey(d),
          periodNumber: p,
        },
      });
      if (moving) {
        const target = addDays(date, shift);
        const tday = await this.timetable.forClasses([input.classId], target, target);
        const occupied = tday.lessons.find(
          (l) => l.periodNumber === toPeriod && l.status !== 'MOVED' && l.status !== 'CANCELLED',
        );
        if (occupied) {
          throw new ConflictException(
            `${DAY_OF_WEEK_LABELS[isoDayOfWeek(target)]} ${formatDateKey(target)} tiết ${toPeriod} đã có ${occupied.subject?.name ?? 'tiết học'}. Chọn tiết trống khác.`,
          );
        }
        const subjectId = input.subjectId ?? base?.subject?.id ?? null;
        const t = await this.teacherOf(input.classId, subjectId);
        await this.prisma.$transaction([
          this.prisma.lessonOverride.upsert({
            where: key(date, input.periodNumber),
            update: {
              status: 'MOVED',
              note: `Dời sang ${DAY_OF_WEEK_LABELS[isoDayOfWeek(target)]} ${formatDateKey(target)} tiết ${toPeriod}.${input.note ? ' ' + input.note : ''}`,
              createdById: adminUserId,
            },
            create: {
              classId: input.classId,
              date: fromDateKey(date),
              periodNumber: input.periodNumber,
              status: 'MOVED',
              note: `Dời sang ${DAY_OF_WEEK_LABELS[isoDayOfWeek(target)]} ${formatDateKey(target)} tiết ${toPeriod}.${input.note ? ' ' + input.note : ''}`,
              createdById: adminUserId,
            },
          }),
          this.prisma.lessonOverride.upsert({
            where: key(target, toPeriod),
            update: {
              status: input.status === 'MAKEUP' ? 'MAKEUP' : 'SWAPPED',
              subjectId,
              teacherId: t?.id ?? null,
              room: input.room ?? base?.room ?? null,
              note: `Dời từ ${DAY_OF_WEEK_LABELS[isoDayOfWeek(date)]} ${formatDateKey(date)} tiết ${input.periodNumber}.${input.note ? ' ' + input.note : ''}`,
              createdById: adminUserId,
            },
            create: {
              classId: input.classId,
              date: fromDateKey(target),
              periodNumber: toPeriod,
              status: input.status === 'MAKEUP' ? 'MAKEUP' : 'SWAPPED',
              subjectId,
              teacherId: t?.id ?? null,
              room: input.room ?? base?.room ?? null,
              note: `Dời từ ${DAY_OF_WEEK_LABELS[isoDayOfWeek(date)]} ${formatDateKey(date)} tiết ${input.periodNumber}.${input.note ? ' ' + input.note : ''}`,
              createdById: adminUserId,
            },
          }),
        ]);
        continue;
      }
      // Không dời: bình thường + đúng môn/phòng gốc + không ghi chú → xóa thay đổi (về TKB gốc)
      const slot = await this.prisma.timetableSlot.findFirst({
        where: {
          classId: input.classId,
          dayOfWeek: isoDayOfWeek(date),
          periodNumber: input.periodNumber,
          semester: { startDate: { lte: fromDateKey(date) }, endDate: { gte: fromDateKey(date) } },
        },
      });
      const sameAsBase =
        input.status === 'NORMAL' &&
        !input.note &&
        slot &&
        (input.subjectId ?? slot.subjectId) === slot.subjectId &&
        (input.room ?? slot.room) === slot.room;
      if (sameAsBase) {
        await this.prisma.lessonOverride.deleteMany({
          where: {
            classId: input.classId,
            date: fromDateKey(date),
            periodNumber: input.periodNumber,
          },
        });
        continue;
      }
      const data = {
        status: input.status,
        subjectId: input.subjectId ?? null,
        teacherId: teacher?.id ?? null,
        room: input.room ?? null,
        note: input.note ?? null,
        createdById: adminUserId,
      };
      await this.prisma.lessonOverride.upsert({
        where: key(date, input.periodNumber),
        update: data,
        create: {
          ...data,
          classId: input.classId,
          date: fromDateKey(date),
          periodNumber: input.periodNumber,
        },
      });
    }

    if (input.notify)
      await this.notify(adminUserId, input.classId, teacher?.userId ?? null, dates, input);
    return { ok: true, dates };
  }

  /** Gửi nhắc nhở thay đổi TKB cho học sinh lớp và giáo viên liên quan */
  private async notify(
    senderId: string,
    classId: string,
    teacherUserId: string | null,
    dates: string[],
    input: LessonEditInput,
  ) {
    const students = await this.prisma.student.findMany({
      where: { classId },
      select: { userId: true },
    });
    const userIds = [
      ...new Set([...students.map((s) => s.userId), ...(teacherUserId ? [teacherUserId] : [])]),
    ];
    const first = dates[0] as string;
    await this.prisma.reminder.create({
      data: {
        title: `Thay đổi thời khóa biểu ${DAY_OF_WEEK_LABELS[isoDayOfWeek(first)]} ${formatDateKey(first)} tiết ${input.periodNumber}`,
        body: `${input.note ?? 'Vui lòng xem thời khóa biểu mới.'}${dates.length > 1 ? ` (áp dụng ${dates.length} tuần)` : ''}`,
        type: 'NOTICE',
        senderId,
        classId,
        recipients: { createMany: { data: userIds.map((userId) => ({ userId })) } },
      },
    });
  }

  /** Khôi phục tiết về TKB gốc (xóa thay đổi) cho một hoặc nhiều tuần */
  async reset(input: LessonResetInput) {
    const dates = await this.datesFor(input.date, input.weeks);
    const r = await this.prisma.lessonOverride.deleteMany({
      where: {
        classId: input.classId,
        periodNumber: input.periodNumber,
        date: { in: dates.map(fromDateKey) },
        adjustmentId: null, // thay đổi do "Điều chỉnh lịch theo ngày" phải xóa ở đó
      },
    });
    return { count: r.count };
  }
}
