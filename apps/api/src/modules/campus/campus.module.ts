import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { CampusController } from './campus.controller';
import { CampusService } from './campus.service';

@Module({
  controllers: [CampusController],
  providers: [PrismaService, CampusService],
  exports: [CampusService],
})
export class CampusModule {}
