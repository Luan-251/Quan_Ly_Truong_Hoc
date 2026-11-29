import { BadRequestException, Injectable } from '@nestjs/common';
import { toDateKey, type MyFees } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';

/** Thông tin chuyển khoản MẪU (chưa kết nối ngân hàng thật) */
const BANK = {
  bankName: 'Vietcombank – CN Phú Nhuận',
  accountNumber: '0071 000 xxx 888',
  accountName: 'TRUONG THPT SAO MAI',
};

@Injectable()
export class FeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Học phí & khoản thu của học sinh đang đăng nhập theo năm học */
  async mine(userId: string, schoolYearId?: string): Promise<MyFees> {
    const student = await this.ctx.requireStudent(userId);
    const year = await this.ctx.currentYear();
    const years = await this.prisma.schoolYear.findMany({
      where: { OR: [{ id: year.id }, { fees: { some: { studentId: student.id } } }] },
      orderBy: { startDate: 'desc' },
      select: { id: true, name: true },
    });
    const yid = schoolYearId && years.some((y) => y.id === schoolYearId) ? schoolYearId : year.id;
    const fees = await this.prisma.fee.findMany({
      where: { studentId: student.id, schoolYearId: yid },
      orderBy: [{ dueDate: 'asc' }, { name: 'asc' }],
    });
    return {
      schoolYears: years,
      schoolYearId: yid,
      items: fees.map((f) => ({
        id: f.id,
        name: f.name,
        amount: f.amount,
        dueDate: f.dueDate ? toDateKey(f.dueDate) : null,
        status: f.status,
        paidAt: f.paidAt?.toISOString() ?? null,
        method: f.method,
        note: f.note,
      })),
      bank: { ...BANK, transferPrefix: `SM ${student.code}` },
    };
  }

  /**
   * Học sinh báo "đã chuyển khoản" → khoản thu chuyển sang "Chờ đối soát".
   * Chỉ quản trị (kế toán) mới xác nhận "Đã nộp".
   */
  async reportTransfer(userId: string, feeIds: string[]): Promise<{ count: number }> {
    const student = await this.ctx.requireStudent(userId);
    const r = await this.prisma.fee.updateMany({
      where: {
        id: { in: feeIds },
        studentId: student.id,
        status: { in: ['UNPAID', 'OVERDUE'] },
      },
      data: { status: 'PENDING', method: 'Chuyển khoản' },
    });
    if (r.count === 0) throw new BadRequestException('Không có khoản thu nào cần thanh toán');
    return { count: r.count };
  }
}
