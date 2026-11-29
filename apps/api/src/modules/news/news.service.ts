import { Injectable } from '@nestjs/common';
import type { NewsItem } from '@school/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Tin tức đã đăng (tin ghim lên đầu), lọc theo chuyên mục */
  async list(category?: string): Promise<NewsItem[]> {
    const rows = await this.prisma.news.findMany({
      where: { publishedAt: { lte: new Date() }, ...(category ? { category } : {}) },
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
}
