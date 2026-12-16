import { Module } from '@nestjs/common';
import { MessagesModule } from '../messages/messages.module';
import { RidesModule } from '../rides/rides.module';
import { RealtimeController } from './realtime.controller';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeService } from './realtime.service';

@Module({
  imports: [RidesModule, MessagesModule],
  controllers: [RealtimeController],
  providers: [RealtimeService, RealtimeGateway],
  exports: [RealtimeService, RealtimeGateway],
})
export class RealtimeModule {}
