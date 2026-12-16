import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { PassengersController } from './passengers.controller';
import { PassengersService } from './passengers.service';

@Module({
  controllers: [PassengersController],
  providers: [PrismaService, PassengersService],
  exports: [PassengersService],
})
export class PassengersModule {}
