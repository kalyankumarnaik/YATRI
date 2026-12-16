import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { RidesModule } from '../rides/rides.module';
import { DriversController } from './drivers.controller';
import { DriversService } from './drivers.service';

@Module({
  imports: [RidesModule],
  controllers: [DriversController],
  providers: [PrismaService, DriversService],
  exports: [DriversService],
})
export class DriversModule {}
