import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const yearInclude = {
  semesters: { orderBy: { order: 'asc' } },
  periods: { orderBy: { number: 'asc' } },
} satisfies Prisma.SchoolYearInclude;
export type CurrentYear = Prisma.SchoolYearGetPayload<{ include: typeof yearInclude }>;

const studentInclude = {
  class: { include: { homeroomTeacher: { select: { id: true, fullName: true, gender: true } } } },
} satisfies Prisma.StudentInclude;
export type CurrentStudent = Prisma.StudentGetPayload<{ include: typeof studentInclude }>;

/** "Cô Trần Thu Hà" / "Thầy Lê Quốc Bảo" */
export function teacherTitle(t: { fullName: string; gender: 'MALE' | 'FEMALE' }): string {
  return `${t.gender === 'FEMALE' ? 'Cô' : 'Thầy'} ${t.fullName}`;
}

/**
 * Ngữ cảnh dùng chung cho mọi module: năm học hiện tại, học sinh / giáo viên đang đăng nhập.
 * Đây là chỗ thực hiện quy tắc bảo mật "học sinh chỉ xem dữ liệu của mình":
 * mọi API /me đều lấy học sinh từ token, KHÔNG nhận mã học sinh từ người dùng.
 */
@Injectable()
export class SchoolContextService {
  constructor(private readonly prisma: PrismaService) {}

  async currentYear(): Promise<CurrentYear> {
    const year = await this.prisma.schoolYear.findFirst({
      where: { isCurrent: true },
      include: yearInclude,
    });
    if (!year) throw new NotFoundException('Chưa cấu hình năm học hiện tại');
    return year;
  }

  /** Học sinh gắn với tài khoản đang đăng nhập (403 nếu tài khoản không phải học sinh). */
  async requireStudent(userId: string): Promise<CurrentStudent> {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      include: studentInclude,
    });
    if (!student) throw new ForbiddenException('Tài khoản không phải học sinh');
    return student;
  }

  /** Giáo viên gắn với tài khoản đang đăng nhập (403 nếu không phải giáo viên). */
  async requireTeacher(userId: string) {
    const teacher = await this.prisma.teacher.findUnique({ where: { userId } });
    if (!teacher) throw new ForbiddenException('Tài khoản không phải giáo viên');
    return teacher;
  }

  /**
   * Kiểm tra giáo viên có dạy (hoặc chủ nhiệm) lớp này trong năm học hiện tại không.
   * Đây là quy tắc "giáo viên chỉ thấy lớp mình dạy" — 403 nếu không.
   */
  async assertTeacherOfClass(teacherId: string, classId: string) {
    const year = await this.currentYear();
    const cls = await this.prisma.class.findFirst({
      where: {
        id: classId,
        schoolYearId: year.id,
        OR: [{ assignments: { some: { teacherId } } }, { homeroomTeacherId: teacherId }],
      },
    });
    if (!cls) throw new ForbiddenException('Bạn không dạy lớp này');
    return cls;
  }

  /** Lớp chủ nhiệm của giáo viên (năm học hiện tại), 403 nếu không chủ nhiệm lớp nào. */
  async requireHomeroomClass(teacherId: string) {
    const year = await this.currentYear();
    const cls = await this.prisma.class.findFirst({
      where: { homeroomTeacherId: teacherId, schoolYearId: year.id },
    });
    if (!cls) throw new ForbiddenException('Bạn không chủ nhiệm lớp nào');
    return cls;
  }

  /** id các lớp (năm học hiện tại) mà giáo viên được phân công dạy hoặc chủ nhiệm. */
  async teacherClassIds(teacherId: string, schoolYearId: string): Promise<string[]> {
    const classes = await this.prisma.class.findMany({
      where: {
        schoolYearId,
        OR: [{ assignments: { some: { teacherId } } }, { homeroomTeacherId: teacherId }],
      },
      select: { id: true },
    });
    return classes.map((c) => c.id);
  }
}
