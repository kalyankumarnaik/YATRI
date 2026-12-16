import { Body, Controller, Get, Header, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { GeoPoint } from '@yatri/types';
import { TtlCache } from '../../common/ttl-cache';
import { LocationsService } from './locations.service';

@ApiTags('Locations')
@Controller('locations')
export class LocationsController {
  private readonly zonesCache = new TtlCache<ReturnType<LocationsService['listZones']>>(8);

  constructor(private readonly locations: LocationsService) {}

  @Get('autocomplete')
  @ApiOperation({ summary: 'Autocomplete urban addresses and pickup landmarks' })
  autocomplete(@Query('q') q = '', @Query('city') city?: string) {
    return this.locations.autocomplete(q, city);
  }

  @Get('reverse')
  @ApiOperation({ summary: 'Reverse geocode coordinates and check service zone eligibility' })
  reverse(@Query('lat') lat: string, @Query('lng') lng: string) {
    return this.locations.reverseGeocode(Number(lat || 12.9716), Number(lng || 77.5946));
  }

  @Post('route-estimate')
  @ApiOperation({ summary: 'Compute multi-stop route distance, duration, and preview polyline' })
  estimateRoute(@Body() body: { pickup: GeoPoint; destination: GeoPoint; stops?: GeoPoint[] }) {
    return this.locations.estimateRoute(body.pickup, body.destination, body.stops ?? []);
  }

  @Get('nearby-drivers')
  @ApiOperation({ summary: 'Discover nearby available drivers (flags simulated telemetry in dev)' })
  nearbyDrivers(
    @Query('lat') lat = '12.9716',
    @Query('lng') lng = '77.5946',
    @Query('radiusKm') radiusKm = '5',
  ) {
    return this.locations.findNearbyDrivers(Number(lat), Number(lng), Number(radiusKm));
  }

  @Get('zones')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({ summary: 'List serviceable cities and service zones' })
  listZones() {
    return this.zonesCache.getOrCompute('zones:all', 60_000, () => this.locations.listZones());
  }

  @Get('safe-hubs')
  @ApiOperation({ summary: 'Recommend NightGuard well-lit pickup hubs near coordinates' })
  safeHubs(@Query('lat') lat = '12.9716', @Query('lng') lng = '77.5946') {
    return this.locations.getWellLitHubs(Number(lat), Number(lng));
  }
}
