import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  leaveRequestSchema,
  saveAttendanceSchema,
  type LeaveRequestInput,
  type SaveAttendanceInput,
} from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { AttendanceService } from './attendance.service';

const classQuery = z.object({
  classId: z.string().min(1),
  date: z.string().min(1),
  period: z.coerce.number().int().min(0).max(9).default(0),
});

@ApiTags('attendance')
@ApiBearerAuth()
@Controller()
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('attendance/me')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Chuyên cần của học sinh + đơn xin nghỉ đã gửi' })
  mine(@CurrentUser() user: RequestUser) {
    return this.attendance.mine(user.id);
  }

  @Post('leave-requests')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Gửi đơn xin nghỉ học (GVCN duyệt)' })
  create(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(leaveRequestSchema)) body: LeaveRequestInput,
  ) {
    return this.attendance.createLeave(user.id, body);
  }

  @Get('attendance/class')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Điểm danh một lớp theo ngày + tiết (0 = cả ngày)' })
  classSheet(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(classQuery)) q: z.infer<typeof classQuery>,
  ) {
    return this.attendance.classSheet(user.id, q.classId, q.date, q.period);
  }

  @Put('attendance/class')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Lưu điểm danh một lớp' })
  saveClass(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(saveAttendanceSchema)) body: SaveAttendanceInput,
  ) {
    return this.attendance.saveClass(user.id, body);
  }
}
