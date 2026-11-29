import { Body, Controller, Get, HttpCode, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  gradeSheetKeySchema,
  saveGradeSheetSchema,
  type GradeSheetKey,
  type SaveGradeSheetInput,
} from '@school/shared';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { GradeSheetsService } from './grade-sheets.service';

const semesterQuery = z.object({ semesterId: z.string().min(1) });

@ApiTags('grade-sheets')
@ApiBearerAuth()
@Controller('grade-sheets')
export class GradeSheetsController {
  constructor(private readonly sheets: GradeSheetsService) {}

  @Get('teaching')
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Tóm tắt các bảng điểm giáo viên phụ trách trong học kỳ' })
  teaching(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(semesterQuery)) q: z.infer<typeof semesterQuery>,
  ) {
    return this.sheets.teachingSummaries(user, q.semesterId);
  }

  @Get('view')
  @Roles('TEACHER', 'ADMIN')
  @ApiOperation({ summary: 'Xem bảng điểm (lớp × môn × học kỳ)' })
  view(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(gradeSheetKeySchema)) q: GradeSheetKey,
  ) {
    return this.sheets.view(user, q);
  }

  @Put()
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Lưu nháp bảng điểm' })
  save(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(saveGradeSheetSchema)) body: SaveGradeSheetInput,
  ) {
    return this.sheets.save(user, body);
  }

  @Post('submit')
  @HttpCode(200)
  @Roles('TEACHER')
  @ApiOperation({ summary: 'Nộp & khóa bảng điểm' })
  submit(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(gradeSheetKeySchema)) body: GradeSheetKey,
  ) {
    return this.sheets.submit(user, body);
  }

  @Post('unlock')
  @HttpCode(200)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Mở khóa bảng điểm (quản trị)' })
  unlock(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(gradeSheetKeySchema)) body: GradeSheetKey,
  ) {
    return this.sheets.unlock(user, body);
  }
}
