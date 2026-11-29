import { Injectable } from '@nestjs/common';
import {
  SCHOOL_WEEKS_PER_YEAR,
  addDays,
  daysBetween,
  schoolWeekNumber,
  startOfWeek,
  toDateKey,
  todayKey,
  type StudentDashboard,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';
import { AttendanceService } from '../attendance/attendance.service';
import { RemindersService } from '../reminders/reminders.service';
import { TimetableService } from '../timetable/timetable.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
    private readonly timetable: TimetableService,
    private readonly reminders: RemindersService,
    private readonly attendance: AttendanceService,
  ) {}

  /** Số liệu trang chủ học sinh */
  async student(userId: string): Promise<StudentDashboard> {
    const student = await this.ctx.requireStudent(userId);
    const year = await this.ctx.currentYear();
    const today = todayKey();
    const weekStart = startOfWeek(today);
    const [week, unread, summary, assignments] = await Promise.all([
      this.timetable.forClasses([student.classId], weekStart, addDays(weekStart, 6)),
      this.reminders.unreadCount(userId),
      this.attendance.summary(student),
      this.prisma.teachingAssignment.findMany({
        where: { classId: student.classId, subject: { weeklyPeriods: { gt: 0 } } },
        include: {
          subject: true,
          teacher: { select: { fullName: true, gender: true } },
        },
        orderBy: { subject: { sortOrder: 'asc' } },
      }),
    ]);

    const yearStart = toDateKey(year.startDate);
    const sem = year.semesters.find(
      (s) => toDateKey(s.startDate) <= today && today <= toDateKey(s.endDate),
    );
    const semester = sem
      ? {
          name: sem.name,
          week: schoolWeekNumber(toDateKey(sem.startDate), today),
          totalWeeks: Math.ceil(
            (daysBetween(toDateKey(sem.startDate), toDateKey(sem.endDate)) + 1) / 7,
          ),
        }
      : null;

    return {
      unreadReminders: unread,
      lessonsThisWeek: week.lessons.filter((l) => l.status !== 'MOVED' && l.status !== 'CANCELLED')
        .length,
      examsThisWeek: week.days.reduce((n, d) => n + d.exams.length, 0),
      schoolWeek: Math.min(SCHOOL_WEEKS_PER_YEAR, Math.max(0, schoolWeekNumber(yearStart, today))),
      totalWeeks: SCHOOL_WEEKS_PER_YEAR,
      semester,
      attendanceRate: summary.presentRate,
      excusedSessions: summary.excused,
      subjects: assignments.map((a) => ({
        subject: {
          id: a.subject.id,
          code: a.subject.code,
          name: a.subject.name,
          shortName: a.subject.shortName,
          color: a.subject.color,
        },
        className: student.class.name,
        teacherName: teacherTitle(a.teacher),
        weeklyPeriods: a.subject.weeklyPeriods,
      })),
    };
  }
}
