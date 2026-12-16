import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { WalletModule } from '../wallet/wallet.module';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  imports: [WalletModule],
  controllers: [SubscriptionsController],
  providers: [PrismaService, SubscriptionsService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
