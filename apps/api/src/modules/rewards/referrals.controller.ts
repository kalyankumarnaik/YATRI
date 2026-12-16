import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { claimReferralSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { RewardsService } from './rewards.service';

@ApiTags('Referrals')
@Controller('referrals')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReferralsController {
  constructor(private readonly rewards: RewardsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get or generate personal referral code and invited user history' })
  getMyReferrals(
    @Req() req: Request & { user: AuthenticatedUser },
    @Query('deviceFingerprint') deviceFingerprint?: string,
  ) {
    return this.rewards.getReferralSummary(req.user.userId, deviceFingerprint);
  }

  @Post('claim')
  @HttpCode(200)
  @ApiOperation({ summary: 'Claim a referral code with self-referral and duplicate device guards' })
  @UsePipes(new ZodValidationPipe(claimReferralSchema))
  claimReferral(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { referralCode: string; deviceFingerprint?: string },
  ) {
    return this.rewards.claimReferral(req.user.userId, body);
  }
}
