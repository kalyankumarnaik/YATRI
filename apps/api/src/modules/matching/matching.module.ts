import { Module } from '@nestjs/common';
import { LocationsModule } from '../locations/locations.module';
import { RidesModule } from '../rides/rides.module';
import { MatchingController } from './matching.controller';
import { MatchingService } from './matching.service';

@Module({
  imports: [RidesModule, LocationsModule],
  controllers: [MatchingController],
  providers: [MatchingService],
  exports: [MatchingService],
})
export class MatchingModule {}
