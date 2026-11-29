import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ROLES } from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import type { RequestUser } from '../../common/types';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { UsersService } from './users.service';

const listQuerySchema = z.object({
  role: z.enum(ROLES).optional(),
  q: z.string().trim().max(100).optional(),
  status: z.enum(['locked', 'pending']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Danh sách tài khoản (chỉ quản trị)' })
  @ApiQuery({ name: 'role', required: false, enum: ROLES })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  list(@Query(new ZodValidationPipe(listQuerySchema)) q: z.infer<typeof listQuerySchema>) {
    return this.users.list(q);
  }

  @Post(':id/lock')
  @HttpCode(200)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Khóa / mở khóa tài khoản' })
  lock(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(z.object({ locked: z.boolean() }))) body: { locked: boolean },
  ) {
    return this.users.setLocked(user.id, id, body.locked);
  }

  @Post(':id/reset-password')
  @HttpCode(200)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Đặt lại mật khẩu (mật khẩu tạm, buộc đổi)' })
  reset(@Param('id') id: string) {
    return this.users.resetPassword(id);
  }
}
