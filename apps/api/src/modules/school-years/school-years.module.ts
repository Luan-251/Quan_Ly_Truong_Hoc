import { Module } from '@nestjs/common';
import { SchoolYearsAdminController } from './school-years-admin.controller';
import { SchoolYearsAdminService } from './school-years-admin.service';
import { SchoolYearsController } from './school-years.controller';
import { SchoolYearsService } from './school-years.service';

@Module({
  controllers: [SchoolYearsController, SchoolYearsAdminController],
  providers: [SchoolYearsService, SchoolYearsAdminService],
  exports: [SchoolYearsService],
})
export class SchoolYearsModule {}
