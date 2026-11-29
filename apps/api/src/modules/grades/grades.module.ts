import { Module } from '@nestjs/common';
import { GradeReportService } from './grade-report.service';
import { GradesController } from './grades.controller';

@Module({
  controllers: [GradesController],
  providers: [GradeReportService],
  exports: [GradeReportService],
})
export class GradesModule {}
