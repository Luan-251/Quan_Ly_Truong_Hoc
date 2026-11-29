import { Module } from '@nestjs/common';
import { TeachersController } from './teachers.controller';
import { TeachersAdminService } from './teachers-admin.service';
import { TeachersService } from './teachers.service';

@Module({
  controllers: [TeachersController],
  providers: [TeachersService, TeachersAdminService],
  exports: [TeachersService],
})
export class TeachersModule {}
