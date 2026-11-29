import { Injectable } from '@nestjs/common';
import {
  SCHOOL_WEEKS_PER_YEAR,
  addDays,
  daysBetween,
  schoolWeekNumber,
  startOfWeek,
  toDateKey,
  todayKey,
  fromDateKey,
  type StudentDashboard,
  type TeacherDashboard,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';
import { AttendanceService } from '../attendance/attendance.service';
import { RemindersService } from '../reminders/reminders.service';
import { TeachersService } from '../teachers/teachers.service';
import { TimetableService } from '../timetable/timetable.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
    private readonly timetable: TimetableService,
    private readonly reminders: RemindersService,
    private readonly attendance: AttendanceService,
    private readonly teachers: TeachersService,
  ) {}

  /** Số liệu trang chủ giáo viên */
  async teacher(userId: string): Promise<TeacherDashboard> {
    const t = await this.ctx.requireTeacher(userId);
    const year = await this.ctx.currentYear();
    const today = todayKey();
    const weekStart = startOfWeek(today);
    const classes = await this.teachers.teachingClasses(t.id);
    const classIds = classes.map((c) => c.id);
    const sem =
      year.semesters.find(
        (s) => toDateKey(s.startDate) <= today && today <= toDateKey(s.endDate),
      ) ?? year.semesters.find((s) => toDateKey(s.startDate) > today);
    const [week, semesterRange, unread, proctor, pending] = await Promise.all([
      this.timetable.forClasses(classIds, weekStart, addDays(weekStart, 6), t.id),
      sem
        ? this.timetable.forClasses(
            classIds,
            toDateKey(sem.startDate),
            toDateKey(sem.endDate),
            t.id,
          )
        : null,
      this.reminders.unreadCount(userId),
      this.prisma.examProctor.count({
        where: {
          teacherId: t.id,
          exam: { date: { gte: fromDateKey(weekStart), lte: fromDateKey(addDays(weekStart, 6)) } },
        },
      }),
      this.prisma.leaveRequest.count({
        where: {
          status: 'PENDING',
          student: { class: { homeroomTeacherId: t.id, schoolYearId: year.id } },
        },
      }),
    ]);
    const active = (l: { status: string }) => l.status !== 'MOVED' && l.status !== 'CANCELLED';
    const semLessons = semesterRange?.lessons.filter(active) ?? [];
    return {
      unreadReminders: unread,
      lessonsThisWeek: week.lessons.filter(active).length,
      weeklyQuota: t.weeklyQuota,
      proctorThisWeek: proctor,
      taught: semLessons.filter((l) => l.date < today).length,
      semesterLessons: semLessons.length,
      makeupLessons: semLessons.filter((l) => l.status === 'MAKEUP' && l.date >= today).length,
      pendingLeaveRequests: pending,
      semesters: year.semesters.map((s) => ({ id: s.id, name: s.name })),
      classes,
    };
  }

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
