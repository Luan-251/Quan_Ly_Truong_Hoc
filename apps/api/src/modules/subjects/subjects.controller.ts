import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { subjectUpdateSchema, type SubjectUpdateInput } from '@school/shared';
import { Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SubjectsService } from './subjects.service';

@ApiTags('subjects')
@ApiBearerAuth()
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly subjects: SubjectsService) {}

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Danh sách môn học' })
  list() {
    return this.subjects.list();
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Sửa môn học' })
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(subjectUpdateSchema)) body: SubjectUpdateInput,
  ) {
    return this.subjects.update(id, body);
  }
}
