import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { PaymentsModule } from '../payments/payments.module';
import { WalletModule } from '../wallet/wallet.module';
import { RefundsController } from './refunds.controller';
import { RefundsService } from './refunds.service';

@Module({
  imports: [PaymentsModule, WalletModule],
  controllers: [RefundsController],
  providers: [PrismaService, RefundsService],
  exports: [RefundsService],
})
export class RefundsModule {}
