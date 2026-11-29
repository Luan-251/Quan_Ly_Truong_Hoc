import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { profileUpdateRequestSchema, type ProfileUpdateRequestInput } from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { ProfileRequestsService } from './profile-requests.service';

const listQuery = z.object({ status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional() });
const reviewBody = z.object({ approve: z.boolean() });

@ApiTags('profile-update-requests')
@ApiBearerAuth()
@Controller('profile-update-requests')
export class ProfileRequestsController {
  constructor(private readonly requests: ProfileRequestsService) {}

  @Post()
  @Roles('STUDENT', 'TEACHER')
  @ApiOperation({ summary: 'Gửi yêu cầu cập nhật thông tin hồ sơ' })
  create(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(profileUpdateRequestSchema)) body: ProfileUpdateRequestInput,
  ) {
    return this.requests.create(user.id, body);
  }

  @Get('me')
  @Roles('STUDENT', 'TEACHER')
  @ApiOperation({ summary: 'Các yêu cầu tôi đã gửi' })
  mine(@CurrentUser() user: RequestUser) {
    return this.requests.mine(user.id);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Danh sách yêu cầu (quản trị)' })
  list(@Query(new ZodValidationPipe(listQuery)) q: z.infer<typeof listQuery>) {
    return this.requests.list(q.status);
  }

  @Post(':id/review')
  @HttpCode(200)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Duyệt / từ chối yêu cầu (quản trị)' })
  review(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewBody)) body: z.infer<typeof reviewBody>,
  ) {
    return this.requests.review(id, user.id, body.approve);
  }
}
