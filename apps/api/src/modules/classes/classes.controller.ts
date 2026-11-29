import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
}
