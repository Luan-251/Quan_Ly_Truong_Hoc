import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/decorators';
import type { RequestUser } from '../../common/types';
import { TeachersService } from './teachers.service';

@ApiTags('teachers')
@ApiBearerAuth()
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachers: TeachersService) {}

  @Get('me')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Hồ sơ giáo viên đang đăng nhập + các lớp đang dạy' })
  me(@CurrentUser() user: RequestUser) {
    return this.teachers.me(user.id);
  }
}
