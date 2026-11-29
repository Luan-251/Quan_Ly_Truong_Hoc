import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { SurveyAnswerInput, SurveyItem, SurveyQuestion } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchoolContextService } from '../../common/school/school-context.service';
import type { RequestUser } from '../../common/types';

/**
 * Kiểm tra câu trả lời khớp với câu hỏi:
 * rating = số 1–5, single = 1 lựa chọn có trong danh sách, multi = mảng lựa chọn, text = chuỗi.
 * Trả về thông báo lỗi đầu tiên (hoặc null nếu hợp lệ).
 */
export function validateAnswers(
  questions: SurveyQuestion[],
  answers: SurveyAnswerInput['answers'],
): string | null {
  for (const key of Object.keys(answers)) {
    if (!questions.some((q) => q.id === key)) return `Câu hỏi ${key} không tồn tại`;
  }
  for (const [i, q] of questions.entries()) {
    const a = answers[q.id];
    const label = `Câu ${i + 1}`;
    if (a === undefined || a === '' || (Array.isArray(a) && a.length === 0)) {
      if (q.type === 'text') continue; // câu tự luận không bắt buộc
      return `${label}: chưa trả lời`;
    }
    if (q.type === 'rating' && (typeof a !== 'number' || a < 1 || a > 5)) {
      return `${label}: chọn mức 1–5`;
    }
    if (q.type === 'single' && (typeof a !== 'string' || !q.options?.includes(a))) {
      return `${label}: lựa chọn không hợp lệ`;
    }
    if (q.type === 'multi' && (!Array.isArray(a) || a.some((x) => !q.options?.includes(x)))) {
      return `${label}: lựa chọn không hợp lệ`;
    }
    if (q.type === 'text' && typeof a !== 'string') return `${label}: cần nhập chữ`;
  }
  return null;
}

@Injectable()
export class SurveysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: SchoolContextService,
  ) {}

  /** Điều kiện khảo sát dành cho người dùng (theo vai trò và lớp) */
  private async whereFor(user: RequestUser): Promise<Prisma.SurveyWhereInput> {
    let classIds: string[] = [];
    if (user.role === 'STUDENT') classIds = [(await this.ctx.requireStudent(user.id)).classId];
    if (user.role === 'TEACHER') {
      const t = await this.ctx.requireTeacher(user.id);
      classIds = await this.ctx.teacherClassIds(t.id, (await this.ctx.currentYear()).id);
    }
    return {
      AND: [
        { OR: [{ audience: null }, { audience: user.role }] },
        { OR: [{ classId: null }, { classId: { in: classIds } }] },
        { startsAt: { lte: new Date() } },
      ],
    };
  }

  async mine(user: RequestUser): Promise<SurveyItem[]> {
    const rows = await this.prisma.survey.findMany({
      where: await this.whereFor(user),
      include: {
        createdBy: { select: { fullName: true } },
        responses: { where: { userId: user.id }, select: { id: true } },
      },
      orderBy: { endsAt: 'asc' },
    });
    const now = new Date();
    return rows.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      // Dữ liệu mẫu ghi đơn vị phát hành trong mô tả, VD Phòng đào tạo
      creatorName: s.description ?? s.createdBy.fullName,
      endsAt: s.endsAt.toISOString(),
      questions: s.questions as unknown as SurveyQuestion[],
      isAnonymous: s.isAnonymous,
      answered: s.responses.length > 0,
      closed: s.endsAt < now,
      audience: s.audience,
    }));
  }

  async answer(
    user: RequestUser,
    surveyId: string,
    input: SurveyAnswerInput,
  ): Promise<{ ok: true }> {
    const survey = await this.prisma.survey.findFirst({
      where: { AND: [{ id: surveyId }, await this.whereFor(user)] },
    });
    if (!survey) throw new NotFoundException('Không tìm thấy khảo sát');
    if (survey.endsAt < new Date()) throw new BadRequestException('Khảo sát đã hết hạn');
    const err = validateAnswers(survey.questions as unknown as SurveyQuestion[], input.answers);
    if (err) throw new BadRequestException(err);
    try {
      await this.prisma.surveyResponse.create({
        data: { surveyId, userId: user.id, answers: input.answers as Prisma.InputJsonValue },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Bạn đã gửi khảo sát này rồi');
      }
      throw e;
    }
    return { ok: true };
  }
}
