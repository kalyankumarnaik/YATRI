import { Module } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { RidesModule } from '../rides/rides.module';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';

@Module({
  imports: [RidesModule],
  controllers: [MessagesController],
  providers: [PrismaService, MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {}
