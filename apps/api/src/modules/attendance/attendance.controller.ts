import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { leaveRequestSchema, type LeaveRequestInput } from '@school/shared';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { AttendanceService } from './attendance.service';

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
}
