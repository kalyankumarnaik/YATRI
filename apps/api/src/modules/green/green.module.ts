import { Module } from '@nestjs/common';
import { RidesModule } from '../rides/rides.module';
import { GreenController } from './green.controller';
import { GreenService } from './green.service';

@Module({
  imports: [RidesModule],
  controllers: [GreenController],
  providers: [GreenService],
  exports: [GreenService],
})
export class GreenModule {}
