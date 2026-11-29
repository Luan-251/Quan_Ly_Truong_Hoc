import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { surveyAnswerSchema, type SurveyAnswerInput } from '@school/shared';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { RequestUser } from '../../common/types';
import { SurveysService } from './surveys.service';

@ApiTags('surveys')
@ApiBearerAuth()
@Controller('surveys')
export class SurveysController {
  constructor(private readonly surveys: SurveysService) {}

  @Get('me')
  @Roles('STUDENT', 'TEACHER')
  @ApiOperation({ summary: 'Khảo sát dành cho tôi' })
  mine(@CurrentUser() user: RequestUser) {
    return this.surveys.mine(user);
  }

  @Post(':id/responses')
  @Roles('STUDENT', 'TEACHER')
  @ApiOperation({ summary: 'Gửi câu trả lời khảo sát' })
  answer(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(surveyAnswerSchema)) body: SurveyAnswerInput,
  ) {
    return this.surveys.answer(user, id, body);
  }
}
