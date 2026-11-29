import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { FeesService } from './fees.service';

const query = z.object({ schoolYearId: z.string().max(60).optional() });
const reportBody = z.object({ feeIds: z.array(z.string().min(1)).min(1).max(50) });

@ApiTags('fees')
@ApiBearerAuth()
@Controller('fees')
export class FeesController {
  constructor(private readonly fees: FeesService) {}

  @Get('me')
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Học phí & khoản thu của học sinh' })
  mine(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(query)) q: z.infer<typeof query>,
  ) {
    return this.fees.mine(user.id, q.schoolYearId);
  }

  @Post('me/report-transfer')
  @HttpCode(200)
  @Roles('STUDENT')
  @ApiOperation({ summary: 'Báo đã chuyển khoản (chờ nhà trường đối soát)' })
  report(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(reportBody)) body: z.infer<typeof reportBody>,
  ) {
    return this.fees.reportTransfer(user.id, body.feeIds);
  }
}
