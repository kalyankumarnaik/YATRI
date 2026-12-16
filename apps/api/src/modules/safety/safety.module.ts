import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { LocationsModule } from '../locations/locations.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RidesModule } from '../rides/rides.module';
import { SafetyController } from './safety.controller';
import { SafetyService } from './safety.service';

@Module({
  imports: [RidesModule, NotificationsModule, LocationsModule],
  controllers: [SafetyController],
  providers: [PrismaService, SafetyService],
  exports: [SafetyService],
})
export class SafetyModule {}
