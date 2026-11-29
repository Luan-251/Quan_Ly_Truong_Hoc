import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SchoolYearsService } from './school-years.service';

@ApiTags('school-years')
@ApiBearerAuth()
@Controller('school-years')
export class SchoolYearsController {
  constructor(private readonly years: SchoolYearsService) {}

  @Get('current')
  @ApiOperation({ summary: 'Năm học hiện tại (học kỳ, giờ tiết, ngày nghỉ) – mọi vai trò' })
  current() {
    return this.years.current();
  }
}
