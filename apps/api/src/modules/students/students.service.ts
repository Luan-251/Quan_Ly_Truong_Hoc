import { Injectable } from '@nestjs/common';
import { RATING_LABELS, toDateKey, type StudentProfile } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService, teacherTitle } from '../../common/school/school-context.service';
import { GradeReportService } from '../grades/grade-report.service';

@Injectable()
export class StudentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
    private readonly reports: GradeReportService,
  ) {}

  /** Hồ sơ của học sinh đang đăng nhập. */
  async me(userId: string): Promise<StudentProfile> {
    const s = await this.ctx.requireStudent(userId);
    const [user, year] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { email: true, avatarColor: true, lastLoginAt: true },
      }),
      this.prisma.schoolYear.findUniqueOrThrow({ where: { id: s.class.schoolYearId } }),
    ]);
    // Niên khóa: năm vào lớp 10 → năm ra trường
    const startYear = year.startDate.getUTCFullYear() - (s.class.grade - 10);
    const options = await this.reports.options(s.id);
    const history: StudentProfile['history'] = [];
    for (const o of options.filter((x) => x.kind === 'YEAR')) {
      const r = await this.reports.report(s.id, o.key);
      history.push({
        schoolYearName: o.schoolYearName,
        className: o.className,
        academic: r.academic ? RATING_LABELS[r.academic] : null,
        conduct: r.conduct ? RATING_LABELS[r.conduct] : null,
      });
    }
    return {
      id: s.id,
      code: s.code,
      fullName: s.fullName,
      gender: s.gender,
      dateOfBirth: toDateKey(s.dateOfBirth),
      placeOfBirth: s.placeOfBirth,
      ethnicity: s.ethnicity,
      address: s.address,
      previousSchool: s.previousSchool,
      status: s.status,
      parentName: s.parentName,
      parentPhone: s.parentPhone,
      email: user.email,
      avatarColor: user.avatarColor,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      class: {
        id: s.class.id,
        name: s.class.name,
        grade: s.class.grade,
        room: s.class.room,
        combination: s.class.combination,
        homeroomTeacher: s.class.homeroomTeacher ? teacherTitle(s.class.homeroomTeacher) : null,
      },
      schoolYearName: year.name,
      cohort: `${startYear} – ${startYear + 3}`,
      history,
    };
  }
}
