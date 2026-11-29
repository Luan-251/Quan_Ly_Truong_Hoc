import { Module } from '@nestjs/common';
import { TimetableController } from './timetable.controller';
import { LessonOverridesService } from './lesson-overrides.service';
import { TimetableService } from './timetable.service';

@Module({
  controllers: [TimetableController],
  providers: [TimetableService, LessonOverridesService],
  exports: [TimetableService],
})
export class TimetableModule {}
