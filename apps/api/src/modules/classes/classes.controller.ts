import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { classUpdateSchema, type ClassUpdateInput } from '@school/shared';
import { z } from 'zod';
import { Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ClassesService } from './classes.service';

const listQuery = z.object({ grade: z.coerce.number().int().min(10).max(12).optional() });

@ApiTags('classes')
@ApiBearerAuth()
@Controller('classes')
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Các lớp năm học hiện tại (quản trị)' })
  list(@Query(new ZodValidationPipe(listQuery)) q: z.infer<typeof listQuery>) {
    return this.classes.list(q.grade);
  }

  @Get(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Chi tiết lớp (phân công các môn, TB lớp)' })
  detail(@Param('id') id: string) {
    return this.classes.detail(id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Sửa phòng, tổ hợp, GVCN của lớp' })
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(classUpdateSchema)) body: ClassUpdateInput,
  ) {
    return this.classes.update(id, body);
  }
}
