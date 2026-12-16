import { Body, Controller, Get, Header, Post, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { GeoPoint, VehicleCategoryCode } from '@yatri/types';
import { fareQuoteRequestSchema } from '@yatri/validation';
import { TtlCache } from '../../common/ttl-cache';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { PricingService } from './pricing.service';

@ApiTags('Pricing')
@Controller('pricing')
export class PricingController {
  private readonly categoryCache = new TtlCache<ReturnType<PricingService['listCategories']>>(8);

  constructor(private readonly pricing: PricingService) {}

  @Get('categories')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({ summary: 'List all 9 vehicle categories with independent pricing rules' })
  categories() {
    return this.categoryCache.getOrCompute('categories:all', 60_000, () =>
      this.pricing.listCategories(),
    );
  }

  @Post('estimate')
  @ApiOperation({ summary: 'Estimate integer-paise fares across all vehicle categories' })
  estimate(
    @Body()
    body: {
      pickup: GeoPoint;
      destination: GeoPoint;
      stops?: GeoPoint[];
      isRoundTrip?: boolean;
      promoCode?: string;
    },
  ) {
    return this.pricing.estimateAllCategories(body);
  }

  @Post('farelock')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lock a fare quote with HMAC signature and configurable TTL' })
  @UsePipes(new ZodValidationPipe(fareQuoteRequestSchema))
  lockFare(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body()
    body: {
      pickup: GeoPoint;
      destination: GeoPoint;
      stops?: GeoPoint[];
      category: VehicleCategoryCode;
      promoCode?: string;
      lockSeconds?: number;
      isRoundTrip?: boolean;
    },
  ) {
    return this.pricing.lockFareQuote(req.user.userId, body);
  }

  @Post('farelock/verify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify an active FareLock quote ID' })
  verify(@Req() req: Request & { user: AuthenticatedUser }, @Body() body: { quoteId: string }) {
    return this.pricing.verifyQuoteById(body.quoteId, req.user.userId);
  }
}
