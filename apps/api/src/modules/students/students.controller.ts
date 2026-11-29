import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/decorators';
import type { RequestUser } from '../../common/types';
import { StudentsService } from './students.service';

@ApiTags('students')
@ApiBearerAuth()
@Controller('students')
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  @Get('me')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Hồ sơ của học sinh đang đăng nhập' })
  me(@CurrentUser() user: RequestUser) {
    return this.students.me(user.id);
  }
}
