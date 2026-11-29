import { Module } from '@nestjs/common';
import { GradeReportService } from './grade-report.service';
import { GradeSheetsController } from './grade-sheets.controller';
import { GradeSheetsService } from './grade-sheets.service';
import { GradesController } from './grades.controller';

@Module({
  controllers: [GradesController, GradeSheetsController],
  providers: [GradeReportService, GradeSheetsService],
  exports: [GradeReportService, GradeSheetsService],
})
export class GradesModule {}
