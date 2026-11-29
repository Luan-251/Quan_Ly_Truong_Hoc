import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser, Role } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

/** Các quan hệ cần lấy kèm để dựng thông tin hiển thị (lớp, tổ chuyên môn). */
export const userWithProfile = Prisma.validator<Prisma.UserDefaultArgs>()({
  include: {
    student: { include: { class: { select: { name: true } } } },
    teacher: { select: { department: true } },
  },
});
export type UserWithProfile = Prisma.UserGetPayload<typeof userWithProfile>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByUsername(username: string): Promise<UserWithProfile | null> {
    return this.prisma.user.findUnique({ where: { username }, ...userWithProfile });
  }

  async getById(id: string): Promise<UserWithProfile> {
    const user = await this.prisma.user.findUnique({ where: { id }, ...userWithProfile });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    return user;
  }

  /** Danh sách tài khoản (quản trị), có lọc theo vai trò và từ khóa. */
  async list(params: { role?: Role; q?: string; page: number; pageSize: number }) {
    const where: Prisma.UserWhereInput = {
      ...(params.role ? { role: params.role } : {}),
      ...(params.q
        ? {
            OR: [
              { username: { contains: params.q, mode: 'insensitive' } },
              { fullName: { contains: params.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: [{ role: 'asc' }, { username: 'asc' }],
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true,
          username: true,
          role: true,
          fullName: true,
          isActive: true,
          mustChangePassword: true,
          lastLoginAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: params.page, pageSize: params.pageSize };
  }

  /** Chuyển bản ghi DB thành dữ liệu an toàn gửi cho frontend (không có passwordHash). */
  toAuthUser(user: UserWithProfile): AuthUser {
    return {
      id: user.id,
      username: user.username,
      role: user.role,
      fullName: user.fullName,
      subtitle: buildSubtitle(user),
      avatarColor: user.avatarColor,
      mustChangePassword: user.mustChangePassword,
    };
  }
}

/** Dòng phụ dưới tên: "Học sinh · 11A3", "Giáo viên · Tổ Hóa – Sinh", "Quản trị hệ thống". */
export function buildSubtitle(user: UserWithProfile): string {
  switch (user.role) {
    case 'STUDENT':
      return user.student ? `Học sinh · ${user.student.class.name}` : 'Học sinh';
    case 'TEACHER':
      return user.teacher ? `Giáo viên · Tổ ${user.teacher.department}` : 'Giáo viên';
    case 'ADMIN':
      return 'Quản trị hệ thống';
  }
}
