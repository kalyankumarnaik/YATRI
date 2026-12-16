import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { DriversModule } from '../drivers/drivers.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RefundsModule } from '../refunds/refunds.module';
import { AdminOpsController } from './admin-ops.controller';
import { AdminOpsService } from './admin-ops.service';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [DriversModule, RefundsModule, NotificationsModule],
  controllers: [AdminController, AdminOpsController],
  providers: [PrismaService, AdminService, AdminOpsService],
  exports: [AdminService, AdminOpsService],
})
export class AdminModule {}
