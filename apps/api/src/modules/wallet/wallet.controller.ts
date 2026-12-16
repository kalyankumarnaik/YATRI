import { Body, Controller, Get, Post, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { walletTopupSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { WalletService } from './wallet.service';

@ApiTags('Wallet')
@Controller('wallet')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WalletController {
  constructor(private readonly wallet: WalletService) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated user wallet balance (integer paise)' })
  getWallet(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.wallet.getOrCreateWallet(req.user.userId);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'List auditable wallet ledger transactions' })
  listTransactions(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.wallet.listTransactions(req.user.userId);
  }

  @Post('topup')
  @ApiOperation({ summary: 'Sandbox idempotent wallet top-up via UPI or Razorpay' })
  @UsePipes(new ZodValidationPipe(walletTopupSchema))
  topUp(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { amountPaise: number; provider: string; idempotencyKey: string },
  ) {
    return this.wallet.topUp(req.user.userId, body);
  }
}
