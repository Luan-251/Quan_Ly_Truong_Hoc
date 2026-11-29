import { Module } from '@nestjs/common';
import { ProfileRequestsController } from './profile-requests.controller';
import { ProfileRequestsService } from './profile-requests.service';

@Module({
  controllers: [ProfileRequestsController],
  providers: [ProfileRequestsService],
  exports: [ProfileRequestsService],
})
export class ProfileRequestsModule {}
