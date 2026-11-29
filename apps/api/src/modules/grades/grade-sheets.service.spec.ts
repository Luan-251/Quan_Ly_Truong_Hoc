import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import type { PrismaService } from '../../common/prisma/prisma.service';
import type { SchoolContextService } from '../../common/school/school-context.service';
import type { RequestUser } from '../../common/types';
import { GradeSheetsService } from './grade-sheets.service';

const teacherUser: RequestUser = {
  id: 'u-ha',
  role: 'TEACHER',
  username: 'GV0412',
  mustChangePassword: false,
};
const key = { classId: 'c1', subjectId: 'hoa', semesterId: 's1' };

/** Dựng service với Prisma / context giả */
function setup(opts: { teacherId?: string; sheetStatus?: 'DRAFT' | 'LOCKED' | null } = {}) {
  const assignment = {
    classId: 'c1',
    subjectId: 'hoa',
    teacherId: 't-ha',
    class: { id: 'c1', name: '11A3', schoolYearId: 'y1' },
    subject: {
      id: 'hoa',
      code: 'HOA',
      name: 'Hóa học',
      shortName: 'Hóa',
      color: '#0f0',
      isScored: true,
      weeklyPeriods: 2,
    },
    teacher: { id: 't-ha', fullName: 'Trần Thu Hà', gender: 'FEMALE' },
  };
  const sheet =
    opts.sheetStatus === null || opts.sheetStatus === undefined
      ? null
      : {
          id: 'sh1',
          status: opts.sheetStatus,
          regularColumns: 3,
          grades: [],
          updatedAt: new Date(),
          lockedAt: null,
        };
  const base = {
    teachingAssignment: { findUnique: jest.fn().mockResolvedValue(assignment) },
    gradeSheet: {
      findUnique: jest.fn().mockResolvedValue(sheet),
      create: jest.fn().mockResolvedValue({ id: 'sh-new', grades: [] }),
      update: jest.fn().mockResolvedValue({}),
    },
    grade: { deleteMany: jest.fn(), createMany: jest.fn() },
    student: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          { id: 'st1', code: 'HS1', fullName: 'Nguyễn Minh Anh', user: { avatarColor: '#000' } },
        ]),
    },
  };
  // $transaction(fn) chạy fn với chính prisma giả
  const prisma = Object.assign(base, {
    $transaction: jest.fn(async (fn: (tx: typeof base) => unknown) => fn(base)),
  });
  const ctx = {
    currentYear: jest.fn().mockResolvedValue({
      id: 'y1',
      name: '2026–2027',
      semesters: [{ id: 's1', name: 'Học kỳ I' }],
    }),
    requireTeacher: jest.fn().mockResolvedValue({ id: opts.teacherId ?? 't-ha' }),
  };
  const service = new GradeSheetsService(
    prisma as unknown as PrismaService,
    ctx as unknown as SchoolContextService,
  );
  return { service, prisma };
}

describe('GradeSheetsService', () => {
  it('forbids a teacher who is not assigned to the class + subject', async () => {
    const { service } = setup({ teacherId: 't-other' });
    await expect(service.view(teacherUser, key)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('shows an empty sheet with default columns before anything is saved', async () => {
    const { service } = setup();
    const v = await service.view(teacherUser, key);
    expect(v.status).toBe('NONE');
    expect(v.regularColumns).toBe(3);
    expect(v.rows[0]).toMatchObject({ studentId: 'st1', regular: [null, null, null] });
  });

  it('refuses to save a locked sheet', async () => {
    const { service } = setup({ sheetStatus: 'LOCKED' });
    await expect(
      service.save(teacherUser, {
        ...key,
        rows: [{ studentId: 'st1', regular: [8], midterm: 7, final: null }],
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects students from another class', async () => {
    const { service } = setup({ sheetStatus: 'DRAFT' });
    await expect(
      service.save(teacherUser, {
        ...key,
        rows: [{ studentId: 'xx', regular: [8], midterm: 7, final: null }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('saves draft: replaces the students grades', async () => {
    const { service, prisma } = setup({ sheetStatus: 'DRAFT' });
    await service.save(teacherUser, {
      ...key,
      rows: [{ studentId: 'st1', regular: [8, null, 9.25], midterm: 7.5, final: null }],
    });
    expect(prisma.grade.deleteMany).toHaveBeenCalled();
    const data = prisma.grade.createMany.mock.calls[0][0].data as {
      type: string;
      column: number;
    }[];
    expect(data.map((d) => `${d.type}${d.column}`)).toEqual(['REGULAR1', 'REGULAR3', 'MIDTERM1']);
  });
});
