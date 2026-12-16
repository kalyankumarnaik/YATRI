import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { DriversModule } from '../drivers/drivers.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [DriversModule],
  controllers: [AdminController],
  providers: [PrismaService, AdminService],
  exports: [AdminService],
})
export class AdminModule {}
