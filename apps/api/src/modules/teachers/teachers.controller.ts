import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  assignmentInputSchema,
  teacherInputSchema,
  type AssignmentInput,
  type TeacherInput,
} from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { TeachersAdminService } from './teachers-admin.service';
import { TeachersService } from './teachers.service';

const listQuery = z.object({ q: z.string().trim().max(100).optional() });

@ApiTags('teachers')
@ApiBearerAuth()
@Controller('teachers')
export class TeachersController {
  constructor(
    private readonly teachers: TeachersService,
    private readonly admin: TeachersAdminService,
  ) {}

  @Get('me')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Hồ sơ giáo viên đang đăng nhập + các lớp đang dạy' })
  me(@CurrentUser() user: RequestUser) {
    return this.teachers.me(user.id);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Danh sách giáo viên + phân công (quản trị)' })
  list(@Query(new ZodValidationPipe(listQuery)) q: z.infer<typeof listQuery>) {
    return this.admin.list(q.q);
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Thêm giáo viên (tự cấp mã + mật khẩu tạm)' })
  create(@Body(new ZodValidationPipe(teacherInputSchema)) body: TeacherInput) {
    return this.admin.create(body);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Sửa thông tin giáo viên, chủ nhiệm' })
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(teacherInputSchema)) body: TeacherInput,
  ) {
    return this.admin.update(id, body);
  }

  @Put(':id/assignments')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Phân công giáo viên dạy một môn ở các lớp' })
  assign(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(assignmentInputSchema)) body: AssignmentInput,
  ) {
    return this.admin.setAssignments(id, body);
  }
}
