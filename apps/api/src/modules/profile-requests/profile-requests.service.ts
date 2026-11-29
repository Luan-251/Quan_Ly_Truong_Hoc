import { Injectable, NotFoundException } from '@nestjs/common';
import type { ProfileUpdateRequestInput, ProfileUpdateRequestItem } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

type Row = {
  id: string;
  userId: string;
  field: string;
  value: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: Date;
  user: { fullName: string; username: string };
};

const toItem = (r: Row): ProfileUpdateRequestItem => ({
  id: r.id,
  userId: r.userId,
  userName: r.user.fullName,
  username: r.user.username,
  field: r.field,
  value: r.value,
  status: r.status,
  createdAt: r.createdAt.toISOString(),
});

const include = { user: { select: { fullName: true, username: true } } } as const;

/** Yêu cầu cập nhật hồ sơ: học sinh / giáo viên gửi, chỉ quản trị duyệt và sửa dữ liệu gốc. */
@Injectable()
export class ProfileRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: ProfileUpdateRequestInput) {
    const row = await this.prisma.profileUpdateRequest.create({
      data: { userId, field: input.field, value: input.value },
      include,
    });
    return toItem(row);
  }

  async mine(userId: string) {
    const rows = await this.prisma.profileUpdateRequest.findMany({
      where: { userId },
      include,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toItem);
  }

  async list(status?: 'PENDING' | 'APPROVED' | 'REJECTED') {
    const rows = await this.prisma.profileUpdateRequest.findMany({
      where: status ? { status } : {},
      include,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return rows.map(toItem);
  }

  async review(id: string, reviewerId: string, approve: boolean) {
    const exists = await this.prisma.profileUpdateRequest.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Không tìm thấy yêu cầu');
    const row = await this.prisma.profileUpdateRequest.update({
      where: { id },
      data: {
        status: approve ? 'APPROVED' : 'REJECTED',
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
      include,
    });
    // Báo kết quả cho người gửi yêu cầu
    await this.prisma.reminder.create({
      data: {
        title: approve
          ? 'Yêu cầu cập nhật hồ sơ đã được duyệt'
          : 'Yêu cầu cập nhật hồ sơ bị từ chối',
        body: `${row.field}: ${row.value}`,
        type: 'NOTICE',
        senderId: reviewerId,
        recipients: { create: { userId: row.userId } },
      },
    });
    return toItem(row);
  }
}
