import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  changePasswordSchema,
  loginSchema,
  refreshSchema,
  type ChangePasswordInput,
  type LoginInput,
  type RefreshInput,
} from '@school/shared';
import type { Request } from 'express';
import { z } from 'zod';
import {
  AllowPasswordChangePending,
  CurrentUser,
  Public,
  SkipAudit,
} from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { AuthService, type ClientInfo } from './auth.service';
import { ChangePasswordDto, LoginDto, RefreshDto } from './dto/auth.dto';

const logoutSchema = z.object({ refreshToken: z.string().optional() });

function clientOf(req: Request): ClientInfo {
  return { ip: req.ip ?? null, userAgent: req.headers['user-agent'] ?? null };
}

/** Giới hạn số lần đăng nhập / phút / IP (đọc LOGIN_RATE_LIMIT trong .env mỗi lần kiểm tra). */
const loginLimit = () => Number(process.env.LOGIN_RATE_LIMIT ?? 5);

@ApiTags('auth')
@SkipAudit() // các thao tác xác thực tự ghi nhật ký chi tiết trong AuthService
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  // Rate limit: tối đa LOGIN_RATE_LIMIT lần / 60 giây / IP
  @Throttle({ default: { limit: loginLimit, ttl: 60_000 } })
  @ApiOperation({ summary: 'Đăng nhập theo vai trò, trả về access + refresh token' })
  @ApiBody({ type: LoginDto })
  login(@Body(new ZodValidationPipe(loginSchema)) body: LoginInput, @Req() req: Request) {
    return this.auth.login(body, clientOf(req));
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Đổi refresh token lấy cặp token mới' })
  @ApiBody({ type: RefreshDto })
  refresh(@Body(new ZodValidationPipe(refreshSchema)) body: RefreshInput, @Req() req: Request) {
    return this.auth.refresh(body.refreshToken, clientOf(req));
  }

  @Post('logout')
  @HttpCode(204)
  @AllowPasswordChangePending()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Đăng xuất (thu hồi refresh token)' })
  @ApiBody({ type: RefreshDto, required: false })
  async logout(
    @Body(new ZodValidationPipe(logoutSchema)) body: z.infer<typeof logoutSchema>,
    @CurrentUser() user: RequestUser,
    @Req() req: Request,
  ): Promise<void> {
    await this.auth.logout(body.refreshToken, user.id, clientOf(req));
  }

  @Get('me')
  @AllowPasswordChangePending()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Thông tin người dùng đang đăng nhập' })
  me(@CurrentUser() user: RequestUser) {
    return this.auth.me(user.id);
  }

  @Post('change-password')
  @HttpCode(200)
  @AllowPasswordChangePending()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Đổi mật khẩu (bắt buộc ở lần đăng nhập đầu)' })
  @ApiBody({ type: ChangePasswordDto })
  changePassword(
    @Body(new ZodValidationPipe(changePasswordSchema)) body: ChangePasswordInput,
    @CurrentUser() user: RequestUser,
    @Req() req: Request,
  ) {
    return this.auth.changePassword(user.id, body, clientOf(req));
  }
}
