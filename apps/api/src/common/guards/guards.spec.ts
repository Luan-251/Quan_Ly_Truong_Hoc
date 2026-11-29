import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ALLOW_PASSWORD_CHANGE_PENDING_KEY, IS_PUBLIC_KEY, ROLES_KEY } from '../decorators';
import type { JwtPayload, RequestUser } from '../types';
import { JwtAuthGuard, extractBearer } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

/** Tạo ExecutionContext giả với request và metadata cho trước. */
function makeContext(req: Record<string, unknown>) {
  const handler = () => undefined;
  return {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

function reflectorWith(meta: Record<string, unknown>): Reflector {
  return { getAllAndOverride: (key: string) => meta[key] } as unknown as Reflector;
}

const jwt = new JwtService({ secret: 'test-secret-test-secret-test-secret-123' });

async function tokenFor(p: Partial<JwtPayload> = {}) {
  return jwt.signAsync({ sub: 'u1', role: 'STUDENT', username: 'HS1', mcp: false, ...p });
}

describe('extractBearer', () => {
  it('parses Bearer header', () => {
    expect(extractBearer('Bearer abc')).toBe('abc');
    expect(extractBearer('Basic abc')).toBeNull();
    expect(extractBearer(undefined)).toBeNull();
  });
});

describe('JwtAuthGuard', () => {
  it('allows @Public routes without token', async () => {
    const guard = new JwtAuthGuard(jwt, reflectorWith({ [IS_PUBLIC_KEY]: true }));
    await expect(guard.canActivate(makeContext({ headers: {} }))).resolves.toBe(true);
  });

  it('rejects missing or invalid token', async () => {
    const guard = new JwtAuthGuard(jwt, reflectorWith({}));
    await expect(guard.canActivate(makeContext({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(
      guard.canActivate(makeContext({ headers: { authorization: 'Bearer nope' } })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('attaches user for a valid token', async () => {
    const guard = new JwtAuthGuard(jwt, reflectorWith({}));
    const req: { headers: Record<string, string>; user?: RequestUser } = {
      headers: { authorization: `Bearer ${await tokenFor()}` },
    };
    await expect(guard.canActivate(makeContext(req))).resolves.toBe(true);
    expect(req.user).toEqual({
      id: 'u1',
      role: 'STUDENT',
      username: 'HS1',
      mustChangePassword: false,
    });
  });

  it('blocks users who must change password, except allowed routes', async () => {
    const token = await tokenFor({ mcp: true });
    const req = { headers: { authorization: `Bearer ${token}` } };
    await expect(
      new JwtAuthGuard(jwt, reflectorWith({})).canActivate(makeContext(req)),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      new JwtAuthGuard(
        jwt,
        reflectorWith({ [ALLOW_PASSWORD_CHANGE_PENDING_KEY]: true }),
      ).canActivate(makeContext(req)),
    ).resolves.toBe(true);
  });
});

describe('RolesGuard', () => {
  const user = (role: RequestUser['role']) => ({ user: { id: 'u', role, username: 'x' } });

  it('allows any logged-in user when no @Roles is set', () => {
    const guard = new RolesGuard(reflectorWith({}));
    expect(guard.canActivate(makeContext(user('STUDENT')))).toBe(true);
  });

  it('allows matching role and rejects others', () => {
    const guard = new RolesGuard(reflectorWith({ [ROLES_KEY]: ['ADMIN'] }));
    expect(guard.canActivate(makeContext(user('ADMIN')))).toBe(true);
    expect(() => guard.canActivate(makeContext(user('TEACHER')))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(makeContext({}))).toThrow(ForbiddenException);
  });
});
