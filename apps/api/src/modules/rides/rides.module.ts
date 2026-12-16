import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { PricingModule } from '../pricing/pricing.module';
import { RidesController } from './rides.controller';
import { RidesService } from './rides.service';

@Module({
  imports: [PricingModule],
  controllers: [RidesController],
  providers: [PrismaService, RidesService],
  exports: [RidesService],
})
export class RidesModule {}
