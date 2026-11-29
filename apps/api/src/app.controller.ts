import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators';
import { PrismaService } from './common/prisma/prisma.service';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  /** Kiểm tra API và kết nối CSDL còn sống (Docker healthcheck dùng route này). */
  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Kiểm tra tình trạng API + CSDL' })
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', time: new Date().toISOString() };
  }
}
