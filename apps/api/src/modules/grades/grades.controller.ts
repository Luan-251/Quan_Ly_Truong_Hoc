import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SchoolContextService } from '../../common/school/school-context.service';
import type { RequestUser } from '../../common/types';
import { GradeReportService } from './grade-report.service';

const reportQuery = z.object({ semester: z.string().trim().max(80).optional() });

@ApiTags('grades')
@ApiBearerAuth()
@Controller('grades')
export class GradesController {
  constructor(
    private readonly reports: GradeReportService,
    private readonly ctx: SchoolContextService,
  ) {}

  @Get('me/options')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Các học kỳ học sinh có thể chọn để xem điểm' })
  async options(@CurrentUser() user: RequestUser) {
    const student = await this.ctx.requireStudent(user.id);
    return this.reports.options(student.id);
  }

  @Get('me')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Kết quả học tập của học sinh (theo học kỳ hoặc cả năm)' })
  @ApiQuery({
    name: 'semester',
    required: false,
    description: 'id học kỳ hoặc "year:<id năm học>"',
  })
  async mine(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(reportQuery)) q: z.infer<typeof reportQuery>,
  ) {
    const student = await this.ctx.requireStudent(user.id);
    return this.reports.report(student.id, q.semester);
  }
}
