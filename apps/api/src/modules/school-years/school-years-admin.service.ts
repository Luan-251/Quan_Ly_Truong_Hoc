import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  addMinutes,
  fromDateKey,
  timeToMinutes,
  toDateKey,
  type CourseInput,
  type CourseItem,
  type HolidayInput,
  type PeriodsUpdateInput,
  type SemesterUpdateInput,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';

/** Quản trị năm học: học kỳ, giờ tiết, ngày nghỉ & sự kiện, khóa học */
@Injectable()
export class SchoolYearsAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  async updateSemester(id: string, input: SemesterUpdateInput) {
    const year = await this.ctx.currentYear();
    const sem = year.semesters.find((s) => s.id === id);
    if (!sem) throw new NotFoundException('Không tìm thấy học kỳ');
    const yStart = toDateKey(year.startDate);
    const yEnd = toDateKey(year.endDate);
    if (input.startDate < yStart || input.endDate > yEnd) {
      throw new BadRequestException(`Học kỳ phải nằm trong năm học (${yStart} → ${yEnd})`);
    }
    // Không chồng lên học kỳ khác
    for (const o of year.semesters.filter((s) => s.id !== id)) {
      if (input.startDate <= toDateKey(o.endDate) && toDateKey(o.startDate) <= input.endDate) {
        throw new BadRequestException(`Trùng thời gian với ${o.name}`);
      }
    }
    await this.prisma.semester.update({
      where: { id },
      data: { startDate: fromDateKey(input.startDate), endDate: fromDateKey(input.endDate) },
    });
    return { ok: true };
  }

  /** Sửa giờ 9 tiết: giờ tăng dần, không chồng nhau; tiết 1–5 sáng, 6–9 chiều */
  async updatePeriods(input: PeriodsUpdateInput) {
    const year = await this.ctx.currentYear();
    for (let i = 1; i < input.starts.length; i++) {
      const prevEnd = timeToMinutes(input.starts[i - 1] as string) + input.minutes;
      if (timeToMinutes(input.starts[i] as string) < prevEnd) {
        throw new BadRequestException(`Tiết ${i + 1} bắt đầu trước khi tiết ${i} kết thúc`);
      }
    }
    await this.prisma.$transaction(
      input.starts.map((start, i) =>
        this.prisma.period.upsert({
          where: { schoolYearId_number: { schoolYearId: year.id, number: i + 1 } },
          update: { startTime: start, endTime: addMinutes(start, input.minutes) },
          create: {
            schoolYearId: year.id,
            number: i + 1,
            startTime: start,
            endTime: addMinutes(start, input.minutes),
            session: i < 5 ? 'MORNING' : 'AFTERNOON',
          },
        }),
      ),
    );
    return { ok: true };
  }

  private async checkInYear(start: string, end: string) {
    const year = await this.ctx.currentYear();
    if (start < toDateKey(year.startDate) || end > toDateKey(year.endDate)) {
      throw new BadRequestException('Ngày nằm ngoài năm học');
    }
    return year;
  }

  async createHoliday(input: HolidayInput) {
    const year = await this.checkInYear(input.startDate, input.endDate);
    return this.prisma.holiday.create({
      data: {
        schoolYearId: year.id,
        name: input.name,
        startDate: fromDateKey(input.startDate),
        endDate: fromDateKey(input.endDate),
        type: input.type,
        scope: input.scope,
      },
    });
  }

  async updateHoliday(id: string, input: HolidayInput) {
    await this.checkInYear(input.startDate, input.endDate);
    const h = await this.prisma.holiday.findUnique({ where: { id } });
    if (!h) throw new NotFoundException('Không tìm thấy ngày nghỉ');
    return this.prisma.holiday.update({
      where: { id },
      data: {
        name: input.name,
        startDate: fromDateKey(input.startDate),
        endDate: fromDateKey(input.endDate),
        type: input.type,
        scope: input.scope,
      },
    });
  }

  async deleteHoliday(id: string) {
    const h = await this.prisma.holiday.findUnique({ where: { id } });
    if (!h) throw new NotFoundException('Không tìm thấy ngày nghỉ');
    await this.prisma.holiday.delete({ where: { id } });
    return { ok: true };
  }

  async courses(): Promise<CourseItem[]> {
    const year = await this.ctx.currentYear();
    const [rows, classes] = await Promise.all([
      this.prisma.course.findMany({
        where: { schoolYearId: year.id },
        orderBy: { startDate: 'asc' },
      }),
      this.prisma.class.findMany({
        where: { schoolYearId: year.id },
        select: { grade: true, _count: { select: { students: true } } },
      }),
    ]);
    const yStart = year.startDate.getUTCFullYear();
    return rows.map((c) => {
      // Khóa bắt đầu năm Y → năm nay đang ở khối 10 + (năm học hiện tại − Y)
      const grade = 10 + (yStart - c.startDate.getUTCFullYear());
      return {
        id: c.id,
        name: c.name,
        description: c.description,
        startDate: toDateKey(c.startDate),
        endDate: toDateKey(c.endDate),
        studentCount: classes
          .filter((k) => k.grade === grade)
          .reduce((a, k) => a + k._count.students, 0),
      };
    });
  }

  async saveCourse(id: string | null, input: CourseInput) {
    const year = await this.ctx.currentYear();
    const data = {
      name: input.name,
      description: input.description ?? null,
      startDate: fromDateKey(input.startDate),
      endDate: fromDateKey(input.endDate),
    };
    if (id) {
      const c = await this.prisma.course.findUnique({ where: { id } });
      if (!c) throw new NotFoundException('Không tìm thấy khóa học');
      await this.prisma.course.update({ where: { id }, data });
    } else {
      await this.prisma.course.create({ data: { ...data, schoolYearId: year.id } });
    }
    return { ok: true };
  }

  async deleteCourse(id: string) {
    const c = await this.prisma.course.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Không tìm thấy khóa học');
    await this.prisma.course.delete({ where: { id } });
    return { ok: true };
  }
}
