import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  examInputSchema,
  proctorsInputSchema,
  type ExamInput,
  type ProctorsInput,
} from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { ExamsAdminService } from './exams-admin.service';
import { ExamsService } from './exams.service';

const listQuery = z.object({ grade: z.coerce.number().int().min(10).max(12).optional() });

@ApiTags('exams')
@ApiBearerAuth()
@Controller('exams')
export class ExamsController {
  constructor(
    private readonly exams: ExamsService,
    private readonly admin: ExamsAdminService,
  ) {}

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

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Lịch thi năm học (quản trị)' })
  list(@Query(new ZodValidationPipe(listQuery)) q: z.infer<typeof listQuery>) {
    return this.admin.list(q.grade);
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Thêm buổi thi' })
  create(@Body(new ZodValidationPipe(examInputSchema)) body: ExamInput) {
    return this.admin.create(body);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Sửa buổi thi' })
  update(@Param('id') id: string, @Body(new ZodValidationPipe(examInputSchema)) body: ExamInput) {
    return this.admin.update(id, body);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Xóa buổi thi' })
  remove(@Param('id') id: string) {
    return this.admin.remove(id);
  }

  @Put(':id/proctors')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Phân công giám thị' })
  proctors(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(proctorsInputSchema)) body: ProctorsInput,
  ) {
    return this.admin.setProctors(id, body.teacherIds);
  }
}
