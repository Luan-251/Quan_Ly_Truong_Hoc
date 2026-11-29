import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { SubjectRow, SubjectUpdateInput } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class SubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<SubjectRow[]> {
    return this.prisma.subject.findMany({
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        color: true,
        weeklyPeriods: true,
        isScored: true,
        defaultLesson: true,
        sortOrder: true,
      },
    });
  }

  async update(id: string, input: SubjectUpdateInput) {
    const exists = await this.prisma.subject.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Không tìm thấy môn học');
    try {
      await this.prisma.subject.update({ where: { id }, data: input });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Tên môn đã tồn tại');
      }
      throw e;
    }
    return (await this.list()).find((s) => s.id === id);
  }
}
