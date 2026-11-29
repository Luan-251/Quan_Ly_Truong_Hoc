import { Module } from '@nestjs/common';
import { GradesModule } from '../grades/grades.module';
import { StudentsController } from './students.controller';
import { StudentsAdminService } from './students-admin.service';
import { StudentsService } from './students.service';

@Module({
  imports: [GradesModule],
  controllers: [StudentsController],
  providers: [StudentsService, StudentsAdminService],
  exports: [StudentsService],
})
export class StudentsModule {}
