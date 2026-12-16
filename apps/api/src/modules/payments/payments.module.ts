import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { RidesModule } from '../rides/rides.module';
import { WalletModule } from '../wallet/wallet.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [RidesModule, WalletModule],
  controllers: [PaymentsController],
  providers: [PrismaService, PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
