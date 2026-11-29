import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { dateRangeSchema } from '../../common/school/query';
import type { RequestUser } from '../../common/types';
import { TimetableService } from './timetable.service';

const rangeSchema = dateRangeSchema(62);
type Range = z.infer<typeof rangeSchema>;

@ApiTags('timetable')
@ApiBearerAuth()
@Controller('timetable')
export class TimetableController {
  constructor(private readonly timetable: TimetableService) {}

  @Get('me')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Thời khóa biểu của lớp học sinh đang học (theo khoảng ngày)' })
  @ApiQuery({ name: 'from', example: '2026-11-30' })
  @ApiQuery({ name: 'to', example: '2026-12-06' })
  mine(@CurrentUser() user: RequestUser, @Query(new ZodValidationPipe(rangeSchema)) q: Range) {
    return this.timetable.forStudent(user.id, q.from, q.to);
  }

  @Get('teaching')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Lịch dạy của giáo viên đang đăng nhập (theo khoảng ngày)' })
  @ApiQuery({ name: 'from', example: '2026-11-30' })
  @ApiQuery({ name: 'to', example: '2026-12-06' })
  teaching(@CurrentUser() user: RequestUser, @Query(new ZodValidationPipe(rangeSchema)) q: Range) {
    return this.timetable.forTeacher(user.id, q.from, q.to);
  }
}
