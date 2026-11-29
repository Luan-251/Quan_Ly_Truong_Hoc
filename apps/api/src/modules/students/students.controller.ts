import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { studentInputSchema, type StudentInput } from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { StudentsAdminService } from './students-admin.service';
import { StudentsService } from './students.service';

const listQuery = z.object({
  classId: z.string().optional(),
  q: z.string().trim().max(100).optional(),
});

@ApiTags('students')
@ApiBearerAuth()
@Controller('students')
export class StudentsController {
  constructor(
    private readonly students: StudentsService,
    private readonly admin: StudentsAdminService,
  ) {}

  @Get('me')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Hồ sơ của học sinh đang đăng nhập' })
  me(@CurrentUser() user: RequestUser) {
    return this.students.me(user.id);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Danh sách hồ sơ học sinh (lọc lớp, tìm kiếm)' })
  list(@Query(new ZodValidationPipe(listQuery)) q: z.infer<typeof listQuery>) {
    return this.admin.list(q);
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Thêm học sinh (tự cấp mã + tài khoản mật khẩu tạm)' })
  create(@Body(new ZodValidationPipe(studentInputSchema)) body: StudentInput) {
    return this.admin.create(body);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Sửa hồ sơ học sinh' })
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(studentInputSchema)) body: StudentInput,
  ) {
    return this.admin.update(id, body);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Xóa hồ sơ (chỉ khi chưa có điểm / chuyên cần)' })
  remove(@Param('id') id: string) {
    return this.admin.remove(id);
  }
}
