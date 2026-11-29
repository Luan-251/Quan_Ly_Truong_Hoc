import { Module } from '@nestjs/common';
import { AttendanceModule } from '../attendance/attendance.module';
import { RemindersModule } from '../reminders/reminders.module';
import { TeachersModule } from '../teachers/teachers.module';
import { TimetableModule } from '../timetable/timetable.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TimetableModule, RemindersModule, AttendanceModule, TeachersModule],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
