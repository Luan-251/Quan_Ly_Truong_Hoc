import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AuthUser, ChangePasswordInput, LoginInput, LoginResponse } from '@school/shared';
import { createHash, randomBytes } from 'node:crypto';
import type { Env } from '../../config/env';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { JwtPayload } from '../../common/types';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UsersService, type UserWithProfile } from '../users/users.service';
import { DUMMY_HASH, hashPassword, verifyPassword } from './password';

/** Thông tin phụ về request để ghi nhật ký. */
export interface ClientInfo {
  ip: string | null;
  userAgent: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Thông báo chung khi sai thông tin: không tiết lộ là sai mã hay sai mật khẩu. */
const INVALID_LOGIN = 'Mã đăng nhập hoặc mật khẩu không đúng';

/** Băm refresh token bằng SHA-256 trước khi lưu DB (lộ DB cũng không dùng được token). */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly audit: AuditLogsService,
  ) {}

  async login(input: LoginInput, client: ClientInfo): Promise<LoginResponse> {
    const user = await this.users.findByUsername(input.username);
    // Luôn so sánh mật khẩu (kể cả khi không có user) để thời gian phản hồi giống nhau
    const ok = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !ok || user.role !== input.role || !user.isActive) {
      await this.audit.record({
        userId: user?.id ?? null,
        action: 'auth.login_failed',
        detail: `username=${input.username}`,
        ...client,
      });
      if (user && ok && !user.isActive) {
        throw new UnauthorizedException('Tài khoản đã bị khóa, vui lòng liên hệ nhà trường');
      }
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.audit.record({ userId: user.id, action: 'auth.login', ...client });
    return this.issueTokens(user, input.remember, client.userAgent);
  }

  /**
   * Đổi refresh token lấy cặp token mới (xoay vòng: token cũ bị thu hồi ngay).
   * Giữ nguyên lựa chọn "ghi nhớ" dựa trên thời hạn token cũ.
   */
  async refresh(refreshToken: string, client: ClientInfo): Promise<LoginResponse> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }
    const user = await this.users.getById(stored.userId);
    if (!user.isActive) throw new UnauthorizedException('Tài khoản đã bị khóa');

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    const lifetimeDays = (stored.expiresAt.getTime() - stored.createdAt.getTime()) / DAY_MS;
    const remember = lifetimeDays > this.config.get('JWT_REFRESH_TTL_DAYS', { infer: true });
    return this.issueTokens(user, remember, client.userAgent);
  }

  async logout(
    refreshToken: string | undefined,
    userId: string,
    client: ClientInfo,
  ): Promise<void> {
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: hashToken(refreshToken), userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await this.audit.record({ userId, action: 'auth.logout', ...client });
  }

  async me(userId: string): Promise<AuthUser> {
    return this.users.toAuthUser(await this.users.getById(userId));
  }

  /**
   * Đổi mật khẩu. Sau khi đổi: thu hồi mọi refresh token cũ (đăng xuất các thiết bị khác)
   * và cấp cặp token mới cho thiết bị hiện tại.
   */
  async changePassword(
    userId: string,
    input: ChangePasswordInput,
    client: ClientInfo,
  ): Promise<LoginResponse> {
    const user = await this.users.getById(userId);
    if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
      throw new BadRequestException({
        message: 'Mật khẩu hiện tại không đúng',
        errors: [{ path: 'currentPassword', message: 'Mật khẩu hiện tại không đúng' }],
      });
    }
    const passwordHash = await hashPassword(input.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash, mustChangePassword: false, passwordChangedAt: new Date() },
      });
    });
    // Đọc lại SAU khi transaction đã commit để lấy đúng mustChangePassword = false
    const updated = await this.users.getById(userId);
    await this.audit.record({
      userId,
      action: 'auth.change_password',
      entity: 'User',
      entityId: userId,
      ...client,
    });
    return this.issueTokens(updated, input.remember ?? false, client.userAgent);
  }

  /** Tạo access token (JWT, sống ngắn) + refresh token (chuỗi ngẫu nhiên, lưu bản băm trong DB). */
  private async issueTokens(
    user: UserWithProfile,
    remember: boolean,
    userAgent: string | null,
  ): Promise<LoginResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      role: user.role,
      username: user.username,
      mcp: user.mustChangePassword,
    };
    const expiresIn = this.config.get('JWT_ACCESS_TTL', { infer: true });
    const accessToken = await this.jwt.signAsync(payload, { expiresIn });

    const refreshToken = randomBytes(48).toString('base64url');
    const days = remember
      ? this.config.get('JWT_REFRESH_REMEMBER_DAYS', { infer: true })
      : this.config.get('JWT_REFRESH_TTL_DAYS', { infer: true });
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + days * DAY_MS),
        userAgent: userAgent?.slice(0, 300) ?? null,
      },
    });

    return { accessToken, refreshToken, expiresIn, user: this.users.toAuthUser(user) };
  }
}
