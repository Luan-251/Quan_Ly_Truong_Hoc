import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { adjustmentInputSchema, type AdjustmentInput } from '@school/shared';
import { CurrentUser, Roles, SkipAudit } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { AdjustmentsService } from './adjustments.service';

@ApiTags('adjustments')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('adjustments')
export class AdjustmentsController {
  constructor(private readonly adjustments: AdjustmentsService) {}

  @Get()
  @ApiOperation({ summary: 'Các điều chỉnh lịch trong năm học' })
  list() {
    return this.adjustments.list();
  }

  @Post('preview')
  @HttpCode(200)
  @SkipAudit() // chỉ xem trước, không thay đổi dữ liệu
  @ApiOperation({ summary: 'Xem trước: lỗi, cảnh báo, số lớp / tiết / học sinh, bảng trước → sau' })
  preview(@Body(new ZodValidationPipe(adjustmentInputSchema)) body: AdjustmentInput) {
    return this.adjustments.preview(body);
  }

  @Post()
  @ApiOperation({ summary: 'Áp dụng điều chỉnh (cập nhật TKB + gửi thông báo)' })
  apply(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(adjustmentInputSchema)) body: AdjustmentInput,
  ) {
    return this.adjustments.apply(user.id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa điều chỉnh → khôi phục TKB như cũ' })
  remove(@Param('id') id: string) {
    return this.adjustments.remove(id);
  }
}
