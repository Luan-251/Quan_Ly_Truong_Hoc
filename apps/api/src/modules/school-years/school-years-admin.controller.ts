import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  courseInputSchema,
  holidayInputSchema,
  periodsUpdateSchema,
  semesterUpdateSchema,
  type CourseInput,
  type HolidayInput,
  type PeriodsUpdateInput,
  type SemesterUpdateInput,
} from '@school/shared';
import { Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SchoolYearsAdminService } from './school-years-admin.service';

/** Quản trị năm học (chỉ ADMIN). Mọi thay đổi được ghi nhật ký tự động. */
@ApiTags('school-years')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller()
export class SchoolYearsAdminController {
  constructor(private readonly admin: SchoolYearsAdminService) {}

  @Patch('semesters/:id')
  @ApiOperation({ summary: 'Sửa ngày bắt đầu / kết thúc học kỳ' })
  semester(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(semesterUpdateSchema)) body: SemesterUpdateInput,
  ) {
    return this.admin.updateSemester(id, body);
  }

  @Put('periods')
  @ApiOperation({ summary: 'Sửa giờ 9 tiết học' })
  periods(@Body(new ZodValidationPipe(periodsUpdateSchema)) body: PeriodsUpdateInput) {
    return this.admin.updatePeriods(body);
  }

  @Post('holidays')
  @ApiOperation({ summary: 'Thêm ngày nghỉ / sự kiện' })
  createHoliday(@Body(new ZodValidationPipe(holidayInputSchema)) body: HolidayInput) {
    return this.admin.createHoliday(body);
  }

  @Patch('holidays/:id')
  @ApiOperation({ summary: 'Sửa ngày nghỉ / sự kiện' })
  updateHoliday(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(holidayInputSchema)) body: HolidayInput,
  ) {
    return this.admin.updateHoliday(id, body);
  }

  @Delete('holidays/:id')
  @ApiOperation({ summary: 'Xóa ngày nghỉ / sự kiện' })
  deleteHoliday(@Param('id') id: string) {
    return this.admin.deleteHoliday(id);
  }

  @Get('courses')
  @ApiOperation({ summary: 'Khóa học (khóa tuyển sinh)' })
  courses() {
    return this.admin.courses();
  }

  @Post('courses')
  @ApiOperation({ summary: 'Thêm khóa học' })
  createCourse(@Body(new ZodValidationPipe(courseInputSchema)) body: CourseInput) {
    return this.admin.saveCourse(null, body);
  }

  @Patch('courses/:id')
  @ApiOperation({ summary: 'Sửa khóa học' })
  updateCourse(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(courseInputSchema)) body: CourseInput,
  ) {
    return this.admin.saveCourse(id, body);
  }

  @Delete('courses/:id')
  @ApiOperation({ summary: 'Xóa khóa học' })
  deleteCourse(@Param('id') id: string) {
    return this.admin.deleteCourse(id);
  }
}
