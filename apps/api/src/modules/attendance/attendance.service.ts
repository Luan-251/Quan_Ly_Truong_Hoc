import { BadRequestException, Injectable } from '@nestjs/common';
import {
  eachDay,
  fromDateKey,
  isoDayOfWeek,
  toDateKey,
  todayKey,
  type LeaveRequestInput,
  type LeaveRequestItem,
  type MyAttendance,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  SchoolContextService,
  teacherTitle,
  type CurrentStudent,
} from '../../common/school/school-context.service';
import { holidayApplies } from '../timetable/resolve';

type LeaveRow = {
  id: string;
  studentId: string;
  fromDate: Date;
  toDate: Date;
  session: 'MORNING' | 'AFTERNOON' | 'EVENING' | null;
  reason: string;
  submittedBy: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote: string | null;
  createdAt: Date;
  student: { fullName: string };
};

export function toLeaveItem(r: LeaveRow): LeaveRequestItem {
  return {
    id: r.id,
    studentId: r.studentId,
    studentName: r.student.fullName,
    fromDate: toDateKey(r.fromDate),
    toDate: toDateKey(r.toDate),
    session: r.session,
    reason: r.reason,
    submittedBy: r.submittedBy,
    status: r.status,
    reviewNote: r.reviewNote,
    createdAt: r.createdAt.toISOString(),
  };
}

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Số ngày học đã qua của năm học hiện tại (trừ Chủ nhật, ngày nghỉ, thời gian nghỉ giữa kỳ). */
  async schoolDaysSoFar(cls: { id: string; name: string; grade: number }): Promise<number> {
    const year = await this.ctx.currentYear();
    const start = toDateKey(year.startDate);
    const end = [toDateKey(year.endDate), todayKey()].sort()[0] as string;
    if (end < start) return 0;
    const holidays = await this.prisma.holiday.findMany({
      where: { schoolYearId: year.id, type: 'HOLIDAY' },
    });
    const sems = year.semesters.map((s) => [toDateKey(s.startDate), toDateKey(s.endDate)]);
    return eachDay(start, end).filter((d) => {
      if (isoDayOfWeek(d) === 7) return false;
      if (!sems.some(([a, b]) => (a as string) <= d && d <= (b as string))) return false;
      return !holidays.some(
        (h) =>
          toDateKey(h.startDate) <= d && d <= toDateKey(h.endDate) && holidayApplies(h.scope, cls),
      );
    }).length;
  }

  /** Thống kê chuyên cần của một học sinh trong năm học hiện tại */
  async summary(
    student: CurrentStudent,
  ): Promise<Omit<MyAttendance, 'leaveRequests' | 'homeroomTeacher'>> {
    const year = await this.ctx.currentYear();
    const records = await this.prisma.attendance.findMany({
      where: { studentId: student.id, date: { gte: year.startDate, lte: year.endDate } },
      orderBy: [{ date: 'desc' }, { periodNumber: 'asc' }],
    });
    const schoolDays = await this.schoolDaysSoFar(student.class);
    // Vắng tính theo buổi cả ngày (periodNumber = 0); đi muộn tính theo lần
    const absent = (s: string) =>
      records.filter((r) => r.status === s && r.periodNumber === 0).length;
    const excused = absent('EXCUSED');
    const unexcused = absent('UNEXCUSED');
    return {
      schoolDays,
      presentRate: schoolDays ? Math.max(0, (schoolDays - excused - unexcused) / schoolDays) : 1,
      excused,
      unexcused,
      late: records.filter((r) => r.status === 'LATE').length,
      records: records.map((r) => ({
        id: r.id,
        date: toDateKey(r.date),
        periodNumber: r.periodNumber,
        status: r.status,
        note: r.note,
      })),
    };
  }

  async mine(userId: string): Promise<MyAttendance> {
    const student = await this.ctx.requireStudent(userId);
    const [summary, leaves] = await Promise.all([
      this.summary(student),
      this.prisma.leaveRequest.findMany({
        where: { studentId: student.id },
        include: { student: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      ...summary,
      leaveRequests: leaves.map(toLeaveItem),
      homeroomTeacher: student.class.homeroomTeacher
        ? teacherTitle(student.class.homeroomTeacher)
        : null,
    };
  }

  /** Học sinh (phụ huynh) gửi đơn xin nghỉ → GVCN duyệt */
  async createLeave(userId: string, input: LeaveRequestInput): Promise<LeaveRequestItem> {
    const student = await this.ctx.requireStudent(userId);
    const year = await this.ctx.currentYear();
    if (input.toDate < toDateKey(year.startDate) || input.fromDate > toDateKey(year.endDate)) {
      throw new BadRequestException('Ngày nghỉ nằm ngoài năm học');
    }
    const row = await this.prisma.leaveRequest.create({
      data: {
        studentId: student.id,
        fromDate: fromDateKey(input.fromDate),
        toDate: fromDateKey(input.toDate),
        session: input.session,
        reason: input.reason,
        submittedBy: input.submittedBy ?? 'Học sinh',
      },
      include: { student: { select: { fullName: true } } },
    });
    return toLeaveItem(row);
  }
}
