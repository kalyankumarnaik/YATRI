import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { VEHICLE_CATEGORY_LIST } from '@yatri/config';
import { computeRouteDistanceKm, estimateTravelDurationMinutes } from '@yatri/geospatial';
import { calculateFareBreakdown, createFareLockQuote, verifyFareLockQuote } from '@yatri/pricing';
import type { FareLockQuote, GeoPoint, VehicleCategoryCode } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';

@Injectable()
export class PricingService {
  private readonly memQuotes = new Map<string, FareLockQuote & { consumedAt?: Date }>();

  constructor(private readonly prisma: PrismaService) {}

  private getHmacSecret(): string {
    return process.env.FARELOCK_HMAC_SECRET ?? 'yatri-dev-farelock-hmac-secret-32-chars';
  }

  listCategories() {
    return VEHICLE_CATEGORY_LIST;
  }

  estimateAllCategories(input: {
    pickup: GeoPoint;
    destination: GeoPoint;
    stops?: GeoPoint[];
    isRoundTrip?: boolean;
    promoCode?: string;
  }) {
    const distanceKm = computeRouteDistanceKm([
      input.pickup,
      ...(input.stops ?? []),
      input.destination,
    ]);
    const durationMin = estimateTravelDurationMinutes(distanceKm);
    const promo = input.promoCode?.trim().toUpperCase() === 'YATRIGREEN' ? 15 : 0;

    return {
      distanceKm,
      durationMinutes: durationMin,
      quotes: VEHICLE_CATEGORY_LIST.map((cat) => ({
        category: cat,
        breakdown: calculateFareBreakdown({
          category: cat.code,
          distanceKm,
          durationMinutes: durationMin,
          isRoundTrip: input.isRoundTrip,
          promoDiscountPct: promo,
          promoMaxDiscountPaise: 5000,
        }),
      })),
    };
  }

  async lockFareQuote(
    passengerId: string,
    input: {
      pickup: GeoPoint;
      destination: GeoPoint;
      stops?: GeoPoint[];
      category: VehicleCategoryCode;
      promoCode?: string;
      lockSeconds?: number;
      isRoundTrip?: boolean;
    },
  ): Promise<FareLockQuote> {
    const distanceKm = computeRouteDistanceKm([
      input.pickup,
      ...(input.stops ?? []),
      input.destination,
    ]);
    const durationMin = estimateTravelDurationMinutes(distanceKm);
    const promo = input.promoCode?.trim().toUpperCase() === 'YATRIGREEN' ? 15 : 0;

    const breakdown = calculateFareBreakdown({
      category: input.category,
      distanceKm,
      durationMinutes: durationMin,
      isRoundTrip: input.isRoundTrip,
      promoDiscountPct: promo,
      promoMaxDiscountPaise: 5000,
    });

    const quote = createFareLockQuote(
      {
        passengerId,
        category: input.category,
        pickup: input.pickup,
        destination: input.destination,
        estimatedDistanceKm: distanceKm,
        estimatedDurationMin: durationMin,
        breakdown,
        ttlSeconds: input.lockSeconds,
      },
      this.getHmacSecret(),
    );

    if (this.prisma.isConnected()) {
      await this.prisma.fareQuote.create({
        data: {
          id: quote.quoteId,
          passengerId,
          categoryCode: quote.category,
          pickupLat: quote.pickup.lat,
          pickupLng: quote.pickup.lng,
          dropLat: quote.destination.lat,
          dropLng: quote.destination.lng,
          estimatedDistanceKm: quote.estimatedDistanceKm,
          estimatedDurationMin: quote.estimatedDurationMin,
          breakdownJson: quote.breakdown as unknown as object,
          totalPaise: quote.breakdown.totalPaise,
          hmacSignature: quote.signature,
          expiresAt: new Date(quote.expiresAtIso),
        },
      });
    } else {
      this.memQuotes.set(quote.quoteId, quote);
    }

    return quote;
  }

  async verifyQuoteById(quoteId: string, passengerId: string): Promise<FareLockQuote> {
    let quote: (FareLockQuote & { consumedAt?: Date | null }) | undefined;

    if (this.prisma.isConnected()) {
      const row = await this.prisma.fareQuote.findUnique({ where: { id: quoteId } });
      if (row) {
        quote = {
          quoteId: row.id,
          passengerId: row.passengerId,
          category: row.categoryCode as VehicleCategoryCode,
          pickup: { lat: row.pickupLat, lng: row.pickupLng },
          destination: { lat: row.dropLat, lng: row.dropLng },
          estimatedDistanceKm: row.estimatedDistanceKm,
          estimatedDurationMin: row.estimatedDurationMin,
          breakdown: row.breakdownJson as unknown as FareLockQuote['breakdown'],
          lockedAtIso: row.createdAt.toISOString(),
          expiresAtIso: row.expiresAt.toISOString(),
          ttlSeconds: Math.round((row.expiresAt.getTime() - row.createdAt.getTime()) / 1000),
          signature: row.hmacSignature,
          adjustmentNotice: 'Verified locked fare quote.',
          consumedAt: row.consumedAt,
        };
      }
    } else {
      quote = this.memQuotes.get(quoteId);
    }

    if (!quote) {
      throw new NotFoundException('FareLock quote not found');
    }
    if (quote.consumedAt) {
      throw new BadRequestException('FareLock quote has already been consumed');
    }
    const check = verifyFareLockQuote(quote, passengerId, this.getHmacSecret());
    if (!check.valid) {
      throw new BadRequestException(check.reason);
    }
    return quote;
  }

  async markQuoteConsumed(quoteId: string): Promise<void> {
    if (this.prisma.isConnected()) {
      await this.prisma.fareQuote.update({
        where: { id: quoteId },
        data: { consumedAt: new Date() },
      });
      return;
    }
    const q = this.memQuotes.get(quoteId);
    if (q) {
      q.consumedAt = new Date();
    }
  }
}
