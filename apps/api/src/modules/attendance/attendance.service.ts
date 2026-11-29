import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import {
  eachDay,
  fromDateKey,
  isoDayOfWeek,
  toDateKey,
  todayKey,
  isDateKey,
  type ClassAttendance,
  type LeaveRequestInput,
  type SaveAttendanceInput,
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
import { byName } from '../grades/grade-sheets.service';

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
      where: {
        studentId: student.id,
        date: { gte: year.startDate, lte: year.endDate },
        // Bản ghi "Có mặt" do giáo viên lưu khi điểm danh không cần hiện cho học sinh
        status: { not: 'PRESENT' },
      },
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

  /** Kiểm tra ngày điểm danh: ngày có thật, trong năm học, không ở tương lai */
  private async checkDate(date: string) {
    if (!isDateKey(date)) throw new BadRequestException('Ngày không hợp lệ');
    const year = await this.ctx.currentYear();
    if (date < toDateKey(year.startDate) || date > toDateKey(year.endDate)) {
      throw new BadRequestException('Ngày nằm ngoài năm học');
    }
    if (date > todayKey()) throw new BadRequestException('Không điểm danh trước cho ngày chưa tới');
  }

  /** Danh sách điểm danh của một lớp (giáo viên dạy lớp đó) */
  async classSheet(
    userId: string,
    classId: string,
    date: string,
    periodNumber: number,
  ): Promise<ClassAttendance> {
    const teacher = await this.ctx.requireTeacher(userId);
    const cls = await this.ctx.assertTeacherOfClass(teacher.id, classId);
    if (!isDateKey(date)) throw new BadRequestException('Ngày không hợp lệ');
    const [students, records] = await Promise.all([
      this.prisma.student.findMany({
        where: { classId },
        select: { id: true, code: true, fullName: true, user: { select: { avatarColor: true } } },
      }),
      this.prisma.attendance.findMany({
        where: { classId, date: fromDateKey(date), periodNumber },
      }),
    ]);
    const byStudent = new Map(records.map((r) => [r.studentId, r]));
    const last = records.reduce<Date | null>(
      (a, r) => (!a || r.createdAt > a ? r.createdAt : a),
      null,
    );
    return {
      classId,
      className: cls.name,
      date,
      periodNumber,
      isHomeroom: cls.homeroomTeacherId === teacher.id,
      savedAt: last?.toISOString() ?? null,
      students: students.sort(byName).map((s) => ({
        studentId: s.id,
        code: s.code,
        fullName: s.fullName,
        avatarColor: s.user.avatarColor,
        status: byStudent.get(s.id)?.status ?? 'PRESENT',
        note: byStudent.get(s.id)?.note ?? '',
      })),
    };
  }

  /**
   * Lưu điểm danh (ghi đè bản cũ của cùng ngày + tiết).
   * Tiết 0 (cả ngày) chỉ GVCN được ghi. Học sinh vắng → gửi nhắc nhở cho học sinh / phụ huynh.
   */
  async saveClass(userId: string, input: SaveAttendanceInput): Promise<ClassAttendance> {
    const teacher = await this.ctx.requireTeacher(userId);
    const cls = await this.ctx.assertTeacherOfClass(teacher.id, input.classId);
    if (input.periodNumber === 0 && cls.homeroomTeacherId !== teacher.id) {
      throw new ForbiddenException('Chỉ GVCN được điểm danh cả ngày');
    }
    await this.checkDate(input.date);
    const students = await this.prisma.student.findMany({
      where: { classId: input.classId },
      select: { id: true, userId: true },
    });
    const ids = new Set(students.map((s) => s.id));
    if (input.records.some((r) => !ids.has(r.studentId))) {
      throw new BadRequestException('Có học sinh không thuộc lớp này');
    }
    const date = fromDateKey(input.date);
    const previous = await this.prisma.attendance.findMany({
      where: { classId: input.classId, date, periodNumber: input.periodNumber },
      select: { studentId: true, status: true },
    });
    await this.prisma.$transaction([
      this.prisma.attendance.deleteMany({
        where: {
          classId: input.classId,
          date,
          periodNumber: input.periodNumber,
          studentId: { in: input.records.map((r) => r.studentId) },
        },
      }),
      this.prisma.attendance.createMany({
        data: input.records.map((r) => ({
          studentId: r.studentId,
          classId: input.classId,
          date,
          periodNumber: input.periodNumber,
          status: r.status,
          note: r.note || null,
          recordedById: teacher.id,
        })),
      }),
    ]);
    // Báo cho học sinh vắng mới (không báo lại người đã được báo ở lần lưu trước)
    const wasAbsent = new Set(
      previous.filter((p) => p.status !== 'PRESENT').map((p) => p.studentId),
    );
    const absent = input.records.filter(
      (r) => (r.status === 'EXCUSED' || r.status === 'UNEXCUSED') && !wasAbsent.has(r.studentId),
    );
    if (absent.length) {
      const when = `${input.date.slice(8)}/${input.date.slice(5, 7)}/${input.date.slice(0, 4)}`;
      await this.prisma.reminder.create({
        data: {
          title: `Ghi nhận vắng học ngày ${when}${input.periodNumber ? ` (tiết ${input.periodNumber})` : ''}`,
          body: 'Phụ huynh vui lòng liên hệ GVCN qua Sổ liên lạc nếu có thắc mắc.',
          type: 'NOTICE',
          senderId: userId,
          recipients: {
            createMany: {
              data: absent.map((a) => ({
                userId: students.find((s) => s.id === a.studentId)?.userId as string,
              })),
            },
          },
        },
      });
    }
    return this.classSheet(userId, input.classId, input.date, input.periodNumber);
  }
}
