import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  fromDateKey,
  toDateKey,
  type AdminStudentRow,
  type CreatedAccount,
  type StudentInput,
} from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';
import { hashPassword, temporaryPassword } from '../auth/password';
import { byName } from '../grades/grade-sheets.service';

const AVATAR_COLORS = ['#3d8bfd', '#9b7bff', '#1ea67a', '#e0533a', '#c98a1a', '#7a4fe0', '#2f6fe0'];

const include = {
  class: { select: { name: true } },
  user: { select: { avatarColor: true, isActive: true } },
} satisfies Prisma.StudentInclude;

function toRow(s: Prisma.StudentGetPayload<{ include: typeof include }>): AdminStudentRow {
  return {
    id: s.id,
    userId: s.userId,
    code: s.code,
    fullName: s.fullName,
    gender: s.gender,
    dateOfBirth: toDateKey(s.dateOfBirth),
    classId: s.classId,
    className: s.class.name,
    parentName: s.parentName,
    parentPhone: s.parentPhone,
    address: s.address,
    placeOfBirth: s.placeOfBirth,
    ethnicity: s.ethnicity,
    previousSchool: s.previousSchool,
    status: s.status,
    avatarColor: s.user.avatarColor,
    isActive: s.user.isActive,
  };
}

/**
 * Quản lý hồ sơ học sinh (chỉ quản trị — kiểm tra bằng @Roles('ADMIN') ở controller).
 * Mọi thay đổi được AuditInterceptor ghi nhật ký.
 */
@Injectable()
export class StudentsAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  private async assertCurrentClass(classId: string) {
    const year = await this.ctx.currentYear();
    const cls = await this.prisma.class.findFirst({
      where: { id: classId, schoolYearId: year.id },
    });
    if (!cls) throw new BadRequestException('Lớp không thuộc năm học hiện tại');
    return { cls, year };
  }

  async list(params: { classId?: string; q?: string }): Promise<AdminStudentRow[]> {
    const year = await this.ctx.currentYear();
    const q = params.q?.trim();
    const rows = await this.prisma.student.findMany({
      where: {
        class: { schoolYearId: year.id },
        ...(params.classId ? { classId: params.classId } : {}),
        ...(q
          ? {
              OR: [
                { fullName: { contains: q, mode: 'insensitive' } },
                { code: { contains: q, mode: 'insensitive' } },
                { parentName: { contains: q, mode: 'insensitive' } },
                { parentPhone: { contains: q } },
              ],
            }
          : {}),
      },
      include,
      take: q && !params.classId ? 100 : 500,
    });
    return rows.sort(byName).map(toRow);
  }

  /**
   * Cấp mã học sinh mới theo khóa: khối 10 năm 2026 → HS2026xxx, khối 11 → HS2025xxx...
   * Lấy số thứ tự lớn nhất hiện có + 1.
   */
  async nextCode(grade: number, yearStart: Date): Promise<string> {
    const prefix = `HS${yearStart.getUTCFullYear() - (grade - 10)}`;
    const last = await this.prisma.student.findFirst({
      where: { code: { startsWith: prefix } },
      orderBy: { code: 'desc' },
      select: { code: true },
    });
    const n = last ? Number(last.code.slice(prefix.length)) + 1 : 1;
    return `${prefix}${String(n).padStart(3, '0')}`;
  }

  /** Thêm học sinh + tạo tài khoản với mật khẩu tạm (hiện một lần cho quản trị) */
  async create(
    input: StudentInput,
  ): Promise<{ student: AdminStudentRow; account: CreatedAccount }> {
    const { cls, year } = await this.assertCurrentClass(input.classId);
    const code = await this.nextCode(cls.grade, year.startDate);
    const password = temporaryPassword();
    const count = await this.prisma.student.count();
    const s = await this.prisma.student.create({
      data: {
        code,
        fullName: input.fullName,
        gender: input.gender,
        dateOfBirth: fromDateKey(input.dateOfBirth),
        class: { connect: { id: input.classId } },
        parentName: input.parentName ?? null,
        parentPhone: input.parentPhone ?? null,
        address: input.address ?? null,
        placeOfBirth: input.placeOfBirth ?? null,
        ethnicity: input.ethnicity ?? null,
        previousSchool: input.previousSchool ?? null,
        status: input.status,
        user: {
          create: {
            username: code,
            passwordHash: await hashPassword(password),
            role: 'STUDENT' as const,
            fullName: input.fullName,
            phone: input.parentPhone ?? null,
            avatarColor: AVATAR_COLORS[count % AVATAR_COLORS.length] as string,
            mustChangePassword: true,
          },
        },
      },
      include,
    });
    return { student: toRow(s), account: { username: code, temporaryPassword: password } };
  }

  async update(id: string, input: StudentInput): Promise<AdminStudentRow> {
    const existing = await this.prisma.student.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy học sinh');
    await this.assertCurrentClass(input.classId);
    const s = await this.prisma.student.update({
      where: { id },
      data: {
        fullName: input.fullName,
        gender: input.gender,
        dateOfBirth: fromDateKey(input.dateOfBirth),
        class: { connect: { id: input.classId } },
        parentName: input.parentName ?? null,
        parentPhone: input.parentPhone ?? null,
        address: input.address ?? null,
        placeOfBirth: input.placeOfBirth ?? null,
        ethnicity: input.ethnicity ?? null,
        previousSchool: input.previousSchool ?? null,
        status: input.status,
        // Đồng bộ tên hiển thị của tài khoản
        user: { update: { fullName: input.fullName } },
      },
      include,
    });
    return toRow(s);
  }

  /**
   * Xóa hồ sơ: chỉ cho xóa khi học sinh CHƯA có điểm / chuyên cần (nhập nhầm).
   * Học sinh đã học → dùng trạng thái "Chuyển đi" để giữ lịch sử.
   */
  async remove(id: string): Promise<{ ok: true }> {
    const s = await this.prisma.student.findUnique({
      where: { id },
      include: { _count: { select: { grades: true, attendances: true, fees: true } } },
    });
    if (!s) throw new NotFoundException('Không tìm thấy học sinh');
    if (s._count.grades || s._count.attendances || s._count.fees) {
      throw new ConflictException(
        'Học sinh đã có điểm / chuyên cần / học phí. Hãy đổi trạng thái sang "Chuyển đi" thay vì xóa.',
      );
    }
    await this.prisma.user.delete({ where: { id: s.userId } });
    return { ok: true };
  }
}
