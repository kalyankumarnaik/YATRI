import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { FleetsController } from './fleets.controller';
import { FleetsService } from './fleets.service';

@Module({
  imports: [VehiclesModule],
  controllers: [FleetsController],
  providers: [PrismaService, FleetsService],
  exports: [FleetsService],
})
export class FleetsModule {}
