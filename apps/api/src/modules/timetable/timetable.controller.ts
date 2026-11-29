import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  lessonEditSchema,
  lessonResetSchema,
  type LessonEditInput,
  type LessonResetInput,
} from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { dateRangeSchema } from '../../common/school/query';
import type { RequestUser } from '../../common/types';
import { LessonOverridesService } from './lesson-overrides.service';
import { TimetableService } from './timetable.service';

const rangeSchema = dateRangeSchema(62);
type Range = z.infer<typeof rangeSchema>;

@ApiTags('timetable')
@ApiBearerAuth()
@Controller('timetable')
export class TimetableController {
  constructor(
    private readonly timetable: TimetableService,
    private readonly overrides: LessonOverridesService,
  ) {}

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

  @Get('classes/:id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'TKB của một lớp theo khoảng ngày (quản trị)' })
  forClass(@Param('id') id: string, @Query(new ZodValidationPipe(rangeSchema)) q: Range) {
    return this.timetable.forClasses([id], q.from, q.to);
  }

  @Put('lessons')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Sửa một tiết theo ngày: đổi môn/phòng, đổi tiết, dạy bù, dời, hủy' })
  edit(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(lessonEditSchema)) body: LessonEditInput,
  ) {
    return this.overrides.edit(user.id, body);
  }

  @Post('lessons/reset')
  @HttpCode(200)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Khôi phục tiết về TKB gốc' })
  reset(@Body(new ZodValidationPipe(lessonResetSchema)) body: LessonResetInput) {
    return this.overrides.reset(body);
  }
}
