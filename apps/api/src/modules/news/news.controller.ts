import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { NewsService } from './news.service';

const query = z.object({ category: z.string().trim().max(50).optional() });

@ApiTags('news')
@ApiBearerAuth()
@Controller('news')
export class NewsController {
  constructor(private readonly news: NewsService) {}

  @Get()
  @ApiOperation({ summary: 'Tin tức nhà trường (mọi vai trò)' })
  @ApiQuery({ name: 'category', required: false })
  list(@Query(new ZodValidationPipe(query)) q: z.infer<typeof query>) {
    return this.news.list(q.category);
  }
}
