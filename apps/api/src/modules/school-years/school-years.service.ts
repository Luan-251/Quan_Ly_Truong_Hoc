import { Injectable } from '@nestjs/common';
import { toDateKey, type SchoolYearInfo } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';
import { yearPeriods, yearSemesters } from '../timetable/timetable.service';

@Injectable()
export class SchoolYearsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Năm học hiện tại: học kỳ, giờ tiết, ngày nghỉ & sự kiện. */
  async current(): Promise<SchoolYearInfo> {
    const year = await this.ctx.currentYear();
    const holidays = await this.prisma.holiday.findMany({
      where: { schoolYearId: year.id },
      orderBy: { startDate: 'asc' },
    });
    return {
      id: year.id,
      name: year.name,
      startDate: toDateKey(year.startDate),
      endDate: toDateKey(year.endDate),
      semesters: yearSemesters(year),
      periods: yearPeriods(year),
      holidays: holidays.map((h) => ({
        id: h.id,
        name: h.name,
        startDate: toDateKey(h.startDate),
        endDate: toDateKey(h.endDate),
        type: h.type,
        scope: h.scope,
      })),
    };
  }
}
