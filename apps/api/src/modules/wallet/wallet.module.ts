import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';

@Module({
  controllers: [WalletController],
  providers: [PrismaService, WalletService],
  exports: [WalletService],
})
export class WalletModule {}
