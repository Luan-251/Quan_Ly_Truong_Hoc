import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { sendReminderSchema, type SendReminderInput } from '@school/shared';
import { CurrentUser, Roles, SkipAudit } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { RemindersService } from './reminders.service';

@ApiTags('reminders')
@ApiBearerAuth()
@Controller('reminders')
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Nhắc nhở gửi đến tôi' })
  mine(@CurrentUser() user: RequestUser) {
    return this.reminders.mine(user.id);
  }

  @Get('me/unread-count')
  @ApiOperation({ summary: 'Số nhắc nhở chưa xem' })
  async unread(@CurrentUser() user: RequestUser) {
    return { count: await this.reminders.unreadCount(user.id) };
  }

  @Post('me/read-all')
  @HttpCode(200)
  @SkipAudit() // chỉ đổi trạng thái đã xem của chính mình, không cần ghi nhật ký
  @ApiOperation({ summary: 'Đánh dấu tất cả đã xem' })
  readAll(@CurrentUser() user: RequestUser) {
    return this.reminders.markAllRead(user.id);
  }

  @Post(':id/read')
  @HttpCode(200)
  @SkipAudit()
  @ApiOperation({ summary: 'Đánh dấu một nhắc nhở đã xem' })
  read(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.reminders.markRead(user.id, id);
  }

  @Post()
  @Roles('TEACHER', 'ADMIN')
  @ApiOperation({ summary: 'Gửi nhắc nhở (GV: lớp mình dạy; QT: toàn trường / khối / lớp)' })
  send(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(sendReminderSchema)) body: SendReminderInput,
  ) {
    return this.reminders.send(user, body);
  }

  @Get('sent')
  @Roles('TEACHER', 'ADMIN')
  @ApiOperation({ summary: 'Nhắc nhở tôi đã gửi' })
  sent(@CurrentUser() user: RequestUser) {
    return this.reminders.sent(user.id);
  }
}
