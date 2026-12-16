import { Body, Controller, HttpCode, Post, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { aiAssistantQuerySchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { AiService } from './ai.service';

@ApiTags('AI Assistant & SmartDemand')
@Controller('ai')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('query')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Query YATRI AI Mobility Assistant with confirmation gating & rule-based fallback',
  })
  @UsePipes(new ZodValidationPipe(aiAssistantQuerySchema))
  queryAssistant(@Body() body: { message: string; currentCity?: string }) {
    return this.ai.queryAssistant(body.message, body.currentCity);
  }

  @Post('confirm')
  @HttpCode(200)
  @ApiOperation({ summary: 'Confirm or cancel a previously prepared AI booking draft action' })
  confirmAction(@Body() body: { actionId: string; confirmed: boolean }) {
    return this.ai.confirmDraftAction(body.actionId, Boolean(body.confirmed));
  }

  @Post('demand-predict')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Predict hourly zone ride demand via SmartDemand ML service or fallback',
  })
  predictDemand(
    @Body()
    body: {
      zoneId?: string;
      hour?: number;
      dayOfWeek?: number;
      weatherRain?: number;
    },
  ) {
    return this.ai.predictDemand(
      body.zoneId ?? 'zn-blr-mgroad',
      body.hour ?? 9,
      body.dayOfWeek ?? 2,
      body.weatherRain ?? 0,
    );
  }
}
