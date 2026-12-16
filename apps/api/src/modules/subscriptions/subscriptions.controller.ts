import { Body, Controller, Get, HttpCode, Post, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { subscriptionPurchaseSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Subscriptions (YATRI Plus)')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List configurable YATRI Plus mobility pass plans' })
  listPlans() {
    return this.subscriptions.listPlans();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get active subscription, remaining credits, and usage analytics' })
  getMySubscriptions(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.subscriptions.getMySubscriptions(req.user.userId);
  }

  @Post('purchase')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Purchase YATRI Plus pass (Daily/Weekly/Monthly/Student/Office/Family)',
  })
  @UsePipes(new ZodValidationPipe(subscriptionPurchaseSchema))
  purchase(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<SubscriptionsService['purchase']>[1],
  ) {
    return this.subscriptions.purchase(req.user.userId, body);
  }

  @Post('redeem-credit')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Redeem 1 ride credit from active subscription with daily/expiry guards',
  })
  redeemCredit(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { rideId: string; discountSavedPaise?: number },
  ) {
    return this.subscriptions.redeemCredit(
      req.user.userId,
      body.rideId ?? `ride-${Date.now()}`,
      body.discountSavedPaise,
    );
  }

  @Post('cancel')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel active YATRI Plus subscription and disable auto-renew' })
  cancelActive(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.subscriptions.cancelActive(req.user.userId);
  }
}
