import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  reviewLeaveSchema,
  setConductSchema,
  type ReviewLeaveInput,
  type SetConductInput,
} from '@school/shared';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { HomeroomService } from './homeroom.service';

@ApiTags('homeroom')
@ApiBearerAuth()
@Controller()
export class HomeroomController {
  constructor(private readonly homeroom: HomeroomService) {}

  @Get('homeroom')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Lớp chủ nhiệm: học sinh, chuyên cần, rèn luyện, đơn xin nghỉ' })
  info(@CurrentUser() user: RequestUser) {
    return this.homeroom.info(user.id);
  }

  @Post('leave-requests/:id/review')
  @HttpCode(200)
  @Roles('TEACHER')
  @ApiOperation({ summary: 'GVCN duyệt / từ chối đơn xin nghỉ' })
  review(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewLeaveSchema)) body: ReviewLeaveInput,
  ) {
    return this.homeroom.reviewLeave(user.id, id, body);
  }

  @Put('homeroom/conduct')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'GVCN đánh giá rèn luyện học kỳ hiện tại' })
  conduct(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(setConductSchema)) body: SetConductInput,
  ) {
    return this.homeroom.setConduct(user.id, body);
  }
}
