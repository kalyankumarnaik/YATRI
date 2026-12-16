import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaService } from './common/prisma.service';
import { GlobalExceptionFilter } from './common/http-exception.filter';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuthModule } from './modules/auth/auth.module';
import { CampusModule } from './modules/campus/campus.module';
import { CommutesModule } from './modules/commutes/commutes.module';
import { DriversModule } from './modules/drivers/drivers.module';
import { FleetsModule } from './modules/fleets/fleets.module';
import { GreenModule } from './modules/green/green.module';
import { HealthController } from './modules/health/health.controller';
import { LocationsModule } from './modules/locations/locations.module';
import { MatchingModule } from './modules/matching/matching.module';
import { MessagesModule } from './modules/messages/messages.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ParcelsModule } from './modules/parcels/parcels.module';
import { PassengersModule } from './modules/passengers/passengers.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PoolModule } from './modules/pool/pool.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { RefundsModule } from './modules/refunds/refunds.module';
import { RewardsModule } from './modules/rewards/rewards.module';
import { RidesModule } from './modules/rides/rides.module';
import { SafetyModule } from './modules/safety/safety.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { SupportModule } from './modules/support/support.module';
import { UsersModule } from './modules/users/users.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { WalletModule } from './modules/wallet/wallet.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 120,
      },
    ]),
    AuthModule,
    UsersModule,
    PassengersModule,
    DriversModule,
    VehiclesModule,
    FleetsModule,
    LocationsModule,
    PricingModule,
    RidesModule,
    MatchingModule,
    MessagesModule,
    NotificationsModule,
    WalletModule,
    PaymentsModule,
    RefundsModule,
    SubscriptionsModule,
    RewardsModule,
    SafetyModule,
    GreenModule,
    CampusModule,
    PoolModule,
    ParcelsModule,
    CommutesModule,
    AiModule,
    AnalyticsModule,
    SupportModule,
    AdminModule,
    RealtimeModule,
  ],
  controllers: [HealthController],
  providers: [
    PrismaService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
  exports: [PrismaService],
})
export class AppModule {}
