import { Injectable, NotFoundException } from '@nestjs/common';
import { fromDateKey, type NewsInput, type NewsItem } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Tin tức đã đăng (tin ghim lên đầu), lọc theo chuyên mục */
  async list(category?: string, all = false): Promise<NewsItem[]> {
    const rows = await this.prisma.news.findMany({
      // Quản trị xem cả tin hẹn ngày đăng (all = true)
      where: {
        ...(all ? {} : { publishedAt: { lte: new Date() } }),
        ...(category ? { category } : {}),
      },
      orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
      take: 100,
    });
    return rows.map((n) => ({
      id: n.id,
      title: n.title,
      summary: n.summary,
      content: n.content,
      category: n.category,
      isPinned: n.isPinned,
      publishedAt: n.publishedAt.toISOString(),
    }));
  }

  private data(input: NewsInput) {
    return {
      title: input.title,
      summary: input.summary,
      content: input.content || input.summary,
      category: input.category,
      isPinned: input.isPinned,
      // Đăng lúc 07:00 giờ Việt Nam của ngày đã chọn (= 00:00 UTC)
      publishedAt: fromDateKey(input.publishedAt),
    };
  }

  async create(authorId: string, input: NewsInput) {
    return this.prisma.news.create({ data: { ...this.data(input), authorId } });
  }

  async update(id: string, input: NewsInput) {
    if (!(await this.prisma.news.findUnique({ where: { id } })))
      throw new NotFoundException('Không tìm thấy tin');
    return this.prisma.news.update({ where: { id }, data: this.data(input) });
  }

  async remove(id: string) {
    if (!(await this.prisma.news.findUnique({ where: { id } })))
      throw new NotFoundException('Không tìm thấy tin');
    await this.prisma.news.delete({ where: { id } });
    return { ok: true };
  }
}
