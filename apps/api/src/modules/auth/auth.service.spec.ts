import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../../common/prisma/prisma.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UsersService, type UserWithProfile } from '../users/users.service';
import { AuthService, hashToken } from './auth.service';
import { hashPassword, verifyPassword } from './password';

const client = { ip: '127.0.0.1', userAgent: 'jest' };

/** Prisma giả: chỉ mô phỏng các hàm AuthService dùng tới. */
function makePrisma() {
  const tokens: Array<{
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    createdAt: Date;
    revokedAt: Date | null;
  }> = [];
  const base = {
    user: { update: jest.fn().mockResolvedValue({}) },
    refreshToken: {
      create: jest.fn(async ({ data }) => {
        tokens.push({ id: `t${tokens.length}`, createdAt: new Date(), revokedAt: null, ...data });
        return data;
      }),
      findUnique: jest.fn(
        async ({ where }) => tokens.find((t) => t.tokenHash === where.tokenHash) ?? null,
      ),
      update: jest.fn(async ({ where, data }) => {
        const t = tokens.find((x) => x.id === where.id);
        if (t) Object.assign(t, data);
        return t;
      }),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
  };
  // $transaction(fn) chạy fn với chính prisma giả
  const prisma = Object.assign(base, {
    $transaction: jest.fn(async (fn: (tx: typeof base) => unknown) => fn(base)),
  });
  return { prisma, tokens };
}

async function makeUser(over: Partial<UserWithProfile> = {}): Promise<UserWithProfile> {
  return {
    id: 'u1',
    username: 'HS2025113',
    passwordHash: await hashPassword('saomai2026'),
    role: 'STUDENT',
    fullName: 'Nguyễn Minh Anh',
    email: null,
    phone: null,
    avatarColor: '#2f6fe0',
    mustChangePassword: true,
    isActive: true,
    lastLoginAt: null,
    passwordChangedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    student: { class: { name: '11A3' } } as UserWithProfile['student'],
    teacher: null,
    ...over,
  };
}

async function setup(user: UserWithProfile | null) {
  const { prisma, tokens } = makePrisma();
  const users = new UsersService(prisma as unknown as PrismaService);
  jest.spyOn(users, 'findByUsername').mockResolvedValue(user);
  jest.spyOn(users, 'getById').mockImplementation(async () => {
    if (!user) throw new Error('not found');
    return user;
  });
  const config = new ConfigService({
    JWT_ACCESS_TTL: 900,
    JWT_REFRESH_TTL_DAYS: 1,
    JWT_REFRESH_REMEMBER_DAYS: 30,
  });
  const jwt = new JwtService({ secret: 'test-secret-test-secret-test-secret-123' });
  const audit = { record: jest.fn() } as unknown as AuditLogsService;
  const service = new AuthService(
    prisma as unknown as PrismaService,
    users,
    jwt,
    config as never,
    audit,
  );
  return { service, prisma, tokens, jwt, audit };
}

describe('AuthService', () => {
  it('logs in with correct role + password and returns tokens', async () => {
    const { service, tokens, jwt } = await setup(await makeUser());
    const res = await service.login(
      { role: 'STUDENT', username: 'HS2025113', password: 'saomai2026', remember: false },
      client,
    );
    expect(res.user).toMatchObject({ fullName: 'Nguyễn Minh Anh', subtitle: 'Học sinh · 11A3' });
    expect(res.user).not.toHaveProperty('passwordHash');
    const payload = await jwt.verifyAsync(res.accessToken);
    expect(payload).toMatchObject({ sub: 'u1', role: 'STUDENT', mcp: true });
    // Refresh token chỉ lưu bản băm
    expect(tokens[0]?.tokenHash).toBe(hashToken(res.refreshToken));
  });

  it('rejects wrong password, wrong role and unknown user with the same message', async () => {
    const { service } = await setup(await makeUser());
    const base = { username: 'HS2025113', remember: false } as const;
    await expect(
      service.login({ ...base, role: 'STUDENT', password: 'sai' }, client),
    ).rejects.toThrow('Mã đăng nhập hoặc mật khẩu không đúng');
    await expect(
      service.login({ ...base, role: 'ADMIN', password: 'saomai2026' }, client),
    ).rejects.toThrow('Mã đăng nhập hoặc mật khẩu không đúng');

    const none = await setup(null);
    await expect(
      none.service.login({ ...base, role: 'STUDENT', password: 'saomai2026' }, client),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects inactive accounts', async () => {
    const { service } = await setup(await makeUser({ isActive: false }));
    await expect(
      service.login(
        { role: 'STUDENT', username: 'HS2025113', password: 'saomai2026', remember: false },
        client,
      ),
    ).rejects.toThrow('Tài khoản đã bị khóa');
  });

  it('rotates refresh tokens: old token cannot be reused', async () => {
    const { service } = await setup(await makeUser());
    const first = await service.login(
      { role: 'STUDENT', username: 'HS2025113', password: 'saomai2026', remember: true },
      client,
    );
    const second = await service.refresh(first.refreshToken, client);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(service.refresh(first.refreshToken, client)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('changes password, clears mustChangePassword and revokes old sessions', async () => {
    const user = await makeUser();
    const { service, prisma } = await setup(user);
    prisma.user.update.mockImplementation(async ({ data }: { data: Partial<UserWithProfile> }) =>
      Object.assign(user, data),
    );

    await expect(
      service.changePassword(
        'u1',
        { currentPassword: 'sai', newPassword: 'MatKhau123', confirmPassword: 'MatKhau123' },
        client,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    const res = await service.changePassword(
      'u1',
      { currentPassword: 'saomai2026', newPassword: 'MatKhau123', confirmPassword: 'MatKhau123' },
      client,
    );
    expect(prisma.refreshToken.updateMany).toHaveBeenCalled();
    expect(res.user.mustChangePassword).toBe(false);
    expect(await verifyPassword('MatKhau123', user.passwordHash)).toBe(true);
  });
});
