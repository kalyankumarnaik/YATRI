import { Body, Controller, Get, HttpCode, Post, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { redeemRewardsSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { RewardsService } from './rewards.service';

@ApiTags('Rewards')
@Controller('rewards')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RewardsController {
  constructor(private readonly rewards: RewardsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get customer loyalty balance, tier, badges, campaigns, and ledger' })
  getMyRewards(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.rewards.getSummary(req.user.userId);
  }

  @Post('redeem')
  @HttpCode(200)
  @ApiOperation({ summary: 'Redeem reward points into Wallet promotional credits' })
  @UsePipes(new ZodValidationPipe(redeemRewardsSchema))
  redeem(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: { points: number }) {
    return this.rewards.redeemPointsToWallet(req.user.userId, body.points);
  }
}
