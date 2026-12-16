import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole } from '@yatri/types';
import { refundRequestSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { RefundsService } from './refunds.service';

@ApiTags('Refunds')
@Controller('refunds')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class RefundsController {
  constructor(private readonly refunds: RefundsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit ride payment refund request' })
  @UsePipes(new ZodValidationPipe(refundRequestSchema))
  requestRefund(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { paymentId: string; amountPaise: number; reason: string },
  ) {
    return this.refunds.requestRefund(req.user.userId, req.user.role, body);
  }

  @Get()
  @ApiOperation({ summary: 'List refund requests scoped to caller' })
  listRefunds(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.refunds.listRefunds(req.user.userId, req.user.role);
  }

  @Post(':id/process')
  @HttpCode(200)
  @Roles(UserRole.SUPPORT_AGENT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Approve and settle refund idempotently to passenger wallet' })
  processRefund(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.refunds.processRefund(id, req.user.userId);
  }
}
