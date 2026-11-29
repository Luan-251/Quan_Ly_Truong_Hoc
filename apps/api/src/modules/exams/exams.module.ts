import { Module } from '@nestjs/common';
import { ExamsController } from './exams.controller';
import { ExamsAdminService } from './exams-admin.service';
import { ExamsService } from './exams.service';

@Module({
  controllers: [ExamsController],
  providers: [ExamsService, ExamsAdminService],
  exports: [ExamsService],
})
export class ExamsModule {}
