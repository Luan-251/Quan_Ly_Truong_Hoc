import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Put,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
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
const exportQuery = gradeSheetKeySchema.extend({ template: z.enum(['0', '1']).default('0') });
const importQuery = gradeSheetKeySchema.extend({
  emptyMode: z.enum(['keep', 'clear']).default('keep'),
  apply: z.enum(['0', '1']).default('0'),
});
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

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

  @Get('locked')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Bảng điểm đã nộp / khóa (quản trị)' })
  locked() {
    return this.sheets.lockedSheets();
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

  @Get('export')
  @Roles('TEACHER', 'ADMIN')
  @ApiOperation({ summary: 'Xuất bảng điểm ra Excel (template=1: file mẫu chỉ có mã + tên HS)' })
  async export(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(exportQuery)) q: z.infer<typeof exportQuery>,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { template, ...key } = q;
    const file = await this.sheets.exportExcel(user, key, template === '1');
    res.set({
      'Content-Type': XLSX,
      'Content-Disposition': `attachment; filename="${file.name}"`,
    });
    return new StreamableFile(file.buffer);
  }

  @Post('import')
  @HttpCode(200)
  @Roles('TEACHER')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @ApiOperation({
    summary: 'Nhập điểm từ Excel: apply=0 kiểm tra trước, apply=1 xác nhận ghi vào CSDL',
  })
  import(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(importQuery)) q: z.infer<typeof importQuery>,
    @UploadedFile() file: { originalname: string; buffer: Buffer } | undefined,
  ) {
    if (!file) throw new BadRequestException('Chưa chọn file');
    if (!/\.xlsx$/i.test(file.originalname)) {
      throw new BadRequestException('Chỉ nhận file Excel .xlsx');
    }
    const { emptyMode, apply, ...key } = q;
    return this.sheets.importExcel(user, key, file.buffer, emptyMode, apply === '1');
  }
}
