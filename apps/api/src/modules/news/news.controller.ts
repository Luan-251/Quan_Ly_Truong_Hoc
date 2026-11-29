import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { newsInputSchema, type NewsInput } from '@school/shared';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { NewsService } from './news.service';

const query = z.object({
  category: z.string().trim().max(50).optional(),
  all: z.enum(['0', '1']).optional(),
});

@ApiTags('news')
@ApiBearerAuth()
@Controller('news')
export class NewsController {
  constructor(private readonly news: NewsService) {}

  @Get()
  @ApiOperation({ summary: 'Tin tức nhà trường (mọi vai trò)' })
  @ApiQuery({ name: 'category', required: false })
  list(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(query)) q: z.infer<typeof query>,
  ) {
    return this.news.list(q.category, q.all === '1' && user.role === 'ADMIN');
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Đăng tin' })
  create(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(newsInputSchema)) body: NewsInput,
  ) {
    return this.news.create(user.id, body);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Sửa tin' })
  update(@Param('id') id: string, @Body(new ZodValidationPipe(newsInputSchema)) body: NewsInput) {
    return this.news.update(id, body);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Xóa tin' })
  remove(@Param('id') id: string) {
    return this.news.remove(id);
  }
}
