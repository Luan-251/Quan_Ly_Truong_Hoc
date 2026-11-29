import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { sendMessageSchema, type SendMessageInput } from '@school/shared';
import { CurrentUser, SkipAudit } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { MessagesService } from './messages.service';

@ApiTags('messages')
@ApiBearerAuth()
@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Get('contacts')
  @ApiOperation({ summary: 'Người tôi được phép nhắn tin' })
  contacts(@CurrentUser() user: RequestUser) {
    return this.messages.contacts(user);
  }

  @Get('threads')
  @ApiOperation({ summary: 'Các cuộc hội thoại' })
  threads(@CurrentUser() user: RequestUser) {
    return this.messages.threads(user);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Số tin nhắn chưa đọc' })
  async unread(@CurrentUser() user: RequestUser) {
    return { count: await this.messages.unreadCount(user.id) };
  }

  @Get('threads/:userId')
  @ApiOperation({ summary: 'Tin nhắn với một người (đánh dấu đã đọc)' })
  thread(@CurrentUser() user: RequestUser, @Param('userId') userId: string) {
    return this.messages.thread(user, userId);
  }

  @Post()
  @SkipAudit() // nội dung tin nhắn riêng tư, không ghi vào nhật ký hệ thống
  @ApiOperation({ summary: 'Gửi tin nhắn' })
  send(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(sendMessageSchema)) body: SendMessageInput,
  ) {
    return this.messages.send(user, body);
  }
}
