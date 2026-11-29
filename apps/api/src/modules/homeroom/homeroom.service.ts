import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  calcSubjectAverage,
  eachDay,
  fromDateKey,
  isoDayOfWeek,
  toDateKey,
  todayKey,
  type HomeroomInfo,
  type LeaveRequestItem,
  type ReviewLeaveInput,
  type SetConductInput,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';
import { toLeaveItem } from '../attendance/attendance.service';
import { scoresOf } from '../grades/grade-report.service';
import { byName } from '../grades/grade-sheets.service';

/**
 * Lớp chủ nhiệm: danh sách học sinh, duyệt đơn xin nghỉ, đánh giá rèn luyện.
 * Chỉ giáo viên chủ nhiệm của lớp được thao tác (kiểm tra ở backend).
 */
@Injectable()
export class HomeroomService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Học kỳ đang diễn ra (hoặc học kỳ gần nhất đã bắt đầu) */
  private async currentSemester() {
    const year = await this.ctx.currentYear();
    const today = todayKey();
    const started = year.semesters.filter((s) => toDateKey(s.startDate) <= today);
    return started.at(-1) ?? year.semesters[0] ?? null;
  }

  async info(userId: string): Promise<HomeroomInfo> {
    const teacher = await this.ctx.requireTeacher(userId);
    const cls = await this.ctx.requireHomeroomClass(teacher.id);
    const sem = await this.currentSemester();
    const year = await this.ctx.currentYear();
    const [students, sheets, absences, evaluations, leaves] = await Promise.all([
      this.prisma.student.findMany({
        where: { classId: cls.id },
        include: { user: { select: { avatarColor: true } } },
      }),
      sem
        ? this.prisma.gradeSheet.findMany({
            where: { classId: cls.id, semesterId: sem.id },
            include: { grades: true },
          })
        : [],
      this.prisma.attendance.groupBy({
        by: ['studentId', 'status'],
        where: {
          classId: cls.id,
          periodNumber: 0,
          status: { in: ['EXCUSED', 'UNEXCUSED'] },
          date: { gte: year.startDate, lte: year.endDate },
        },
        _count: true,
      }),
      sem
        ? this.prisma.studentEvaluation.findMany({
            where: { semesterId: sem.id, student: { classId: cls.id } },
          })
        : [],
      this.prisma.leaveRequest.findMany({
        where: { student: { classId: cls.id } },
        include: { student: { select: { fullName: true } } },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        take: 50,
      }),
    ]);
    const avgOf = (sid: string) => {
      const avgs = sheets
        .map((sh) => calcSubjectAverage(scoresOf(sh.grades, sid, sh.regularColumns))?.value)
        .filter((x): x is number => x !== undefined);
      return avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null;
    };
    const absent = (sid: string, st: string) =>
      absences.find((a) => a.studentId === sid && a.status === st)?._count ?? 0;
    return {
      classId: cls.id,
      className: cls.name,
      room: cls.room,
      combination: cls.combination,
      semester: sem ? { id: sem.id, name: sem.name } : null,
      students: students.sort(byName).map((s) => ({
        studentId: s.id,
        userId: s.userId,
        code: s.code,
        fullName: s.fullName,
        avatarColor: s.user.avatarColor,
        gender: s.gender,
        dateOfBirth: toDateKey(s.dateOfBirth),
        parentName: s.parentName,
        parentPhone: s.parentPhone,
        status: s.status,
        average: avgOf(s.id),
        excused: absent(s.id, 'EXCUSED'),
        unexcused: absent(s.id, 'UNEXCUSED'),
        conduct: evaluations.find((e) => e.studentId === s.id)?.conduct ?? null,
      })),
      leaveRequests: leaves.map(toLeaveItem),
    };
  }

  /** Duyệt / từ chối đơn xin nghỉ. Duyệt → ghi "vắng có phép" cho các ngày học trong đơn. */
  async reviewLeave(
    userId: string,
    id: string,
    input: ReviewLeaveInput,
  ): Promise<LeaveRequestItem> {
    const teacher = await this.ctx.requireTeacher(userId);
    const cls = await this.ctx.requireHomeroomClass(teacher.id);
    const req = await this.prisma.leaveRequest.findUnique({
      where: { id },
      include: { student: { select: { fullName: true, classId: true, userId: true } } },
    });
    if (!req) throw new NotFoundException('Không tìm thấy đơn');
    if (req.student.classId !== cls.id) {
      throw new ForbiddenException('Đơn không thuộc lớp bạn chủ nhiệm');
    }
    if (req.status !== 'PENDING') throw new ConflictException('Đơn đã được xử lý');

    const updated = await this.prisma.$transaction(async (tx) => {
      const r = await tx.leaveRequest.update({
        where: { id },
        data: {
          status: input.approve ? 'APPROVED' : 'REJECTED',
          reviewedById: teacher.id,
          reviewedAt: new Date(),
          reviewNote: input.note ?? null,
        },
        include: { student: { select: { fullName: true } } },
      });
      if (input.approve) {
        const days = eachDay(toDateKey(req.fromDate), toDateKey(req.toDate)).filter(
          (d) => isoDayOfWeek(d) !== 7,
        );
        for (const d of days) {
          await tx.attendance.upsert({
            where: {
              studentId_date_periodNumber: {
                studentId: req.studentId,
                date: fromDateKey(d),
                periodNumber: 0,
              },
            },
            update: { status: 'EXCUSED', note: `Theo đơn: ${req.reason}`.slice(0, 200) },
            create: {
              studentId: req.studentId,
              classId: cls.id,
              date: fromDateKey(d),
              periodNumber: 0,
              status: 'EXCUSED',
              note: `Theo đơn: ${req.reason}`.slice(0, 200),
              recordedById: teacher.id,
            },
          });
        }
      }
      await tx.reminder.create({
        data: {
          title: input.approve ? 'Đơn xin nghỉ đã được duyệt' : 'Đơn xin nghỉ bị từ chối',
          body:
            input.note ||
            (input.approve ? 'GVCN đã duyệt đơn xin nghỉ.' : 'Vui lòng liên hệ GVCN.'),
          type: 'NOTICE',
          senderId: userId,
          recipients: { create: { userId: req.student.userId } },
        },
      });
      return r;
    });
    return toLeaveItem(updated);
  }

  /** Đánh giá rèn luyện học kỳ hiện tại cho một học sinh lớp chủ nhiệm */
  async setConduct(userId: string, input: SetConductInput) {
    const teacher = await this.ctx.requireTeacher(userId);
    const cls = await this.ctx.requireHomeroomClass(teacher.id);
    const student = await this.prisma.student.findUnique({ where: { id: input.studentId } });
    if (!student || student.classId !== cls.id) {
      throw new ForbiddenException('Học sinh không thuộc lớp bạn chủ nhiệm');
    }
    const sem = await this.currentSemester();
    if (!sem) throw new BadRequestException('Chưa có học kỳ');
    await this.prisma.studentEvaluation.upsert({
      where: { studentId_semesterId: { studentId: student.id, semesterId: sem.id } },
      update: { conduct: input.conduct },
      create: { studentId: student.id, semesterId: sem.id, conduct: input.conduct },
    });
    return { ok: true };
  }
}
