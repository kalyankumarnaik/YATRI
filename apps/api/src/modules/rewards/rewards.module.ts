import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { WalletModule } from '../wallet/wallet.module';
import { ReferralsController } from './referrals.controller';
import { RewardsController } from './rewards.controller';
import { RewardsService } from './rewards.service';

@Module({
  imports: [WalletModule],
  controllers: [RewardsController, ReferralsController],
  providers: [PrismaService, RewardsService],
  exports: [RewardsService],
})
export class RewardsModule {}
