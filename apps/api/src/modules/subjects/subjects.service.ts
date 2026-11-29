import { Injectable } from '@nestjs/common';
import type { SubjectRow } from '@school/shared';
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
}
