import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/decorators';
import type { RequestUser } from '../../common/types';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('student')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Số liệu trang chủ học sinh' })
  student(@CurrentUser() user: RequestUser) {
    return this.dashboard.student(user.id);
  }

  @Get('teacher')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Số liệu trang chủ giáo viên' })
  teacher(@CurrentUser() user: RequestUser) {
    return this.dashboard.teacher(user.id);
  }

  @Get('admin')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Số liệu bảng điều khiển quản trị' })
  admin() {
    return this.dashboard.admin();
  }
}
