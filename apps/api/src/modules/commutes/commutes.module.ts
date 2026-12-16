import { Module } from '@nestjs/common';
import { CommutesController } from './commutes.controller';
import { CommutesService } from './commutes.service';

@Module({
  controllers: [CommutesController],
  providers: [CommutesService],
  exports: [CommutesService],
})
export class CommutesModule {}
