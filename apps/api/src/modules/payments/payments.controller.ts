import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PaymentMethod } from '@yatri/types';
import { createPaymentOrderSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('orders')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create idempotent ride payment order (Razorpay/UPI sandbox, Wallet, Cash)',
  })
  @UsePipes(new ZodValidationPipe(createPaymentOrderSchema))
  createOrder(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { rideId: string; method: PaymentMethod; idempotencyKey: string },
  ) {
    return this.payments.createOrder(req.user.userId, body);
  }

  @Post(':id/capture')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Capture authorized or sandbox payment order' })
  capturePayment(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.payments.capturePayment(id, req.user.userId, req.user.role);
  }

  @Post('webhooks/razorpay')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify HMAC-SHA256 Razorpay sandbox webhook with replay idempotency' })
  handleWebhook(
    @Headers('x-razorpay-signature') signature: string | undefined,
    @Body()
    body: {
      eventId: string;
      event: 'payment.captured' | 'payment.failed';
      orderId: string;
      providerPaymentId: string;
    },
  ) {
    return this.payments.handleWebhook(body, signature);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List caller payment history' })
  listPayments(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.payments.listPayments(req.user.userId, req.user.role);
  }
}
