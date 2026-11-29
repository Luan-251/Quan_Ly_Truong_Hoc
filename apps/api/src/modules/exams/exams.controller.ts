import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/decorators';
import type { RequestUser } from '../../common/types';
import { ExamsService } from './exams.service';

@ApiTags('exams')
@ApiBearerAuth()
@Controller('exams')
export class ExamsController {
  constructor(private readonly exams: ExamsService) {}

  @Get('me')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Lịch thi & kiểm tra của học sinh' })
  mine(@CurrentUser() user: RequestUser) {
    return this.exams.forStudent(user.id);
  }

  @Get('proctoring')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Lịch coi thi của giáo viên' })
  proctoring(@CurrentUser() user: RequestUser) {
    return this.exams.proctoring(user.id);
  }
}
