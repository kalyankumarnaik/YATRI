import { Injectable } from '@nestjs/common';
import { SERVICEABLE_CITIES } from '@yatri/config';
import {
  computeRouteDistanceKm,
  estimateTravelDurationMinutes,
  findNearestWellLitHubs,
  findServiceableCity,
  generateSimulatedRouteTrack,
} from '@yatri/geospatial';
import type { GeoPoint } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';

const MOCK_LANDMARKS = [
  {
    id: 'lm-blr-1',
    cityCode: 'BLR',
    label: 'MG Road Metro Station, Bengaluru',
    lat: 12.9756,
    lng: 77.6066,
  },
  {
    id: 'lm-blr-2',
    cityCode: 'BLR',
    label: 'Indiranagar 100ft Road, Bengaluru',
    lat: 12.9784,
    lng: 77.6408,
  },
  {
    id: 'lm-blr-3',
    cityCode: 'BLR',
    label: 'Koramangala 4th Block, Bengaluru',
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    id: 'lm-blr-4',
    cityCode: 'BLR',
    label: 'Kempegowda International Airport, Bengaluru',
    lat: 13.1986,
    lng: 77.7066,
  },
  {
    id: 'lm-blr-5',
    cityCode: 'BLR',
    label: 'KSR Bengaluru City Railway Station',
    lat: 12.9781,
    lng: 77.5697,
  },
  {
    id: 'lm-hyd-1',
    cityCode: 'HYD',
    label: 'HITEC City Mindspace, Hyderabad',
    lat: 17.4435,
    lng: 78.3772,
  },
  {
    id: 'lm-hyd-2',
    cityCode: 'HYD',
    label: 'Secunderabad Railway Station, Hyderabad',
    lat: 17.4344,
    lng: 78.5013,
  },
  {
    id: 'lm-pun-1',
    cityCode: 'PUN',
    label: 'Shivajinagar Plaza, Pune',
    lat: 18.5308,
    lng: 73.8475,
  },
  {
    id: 'lm-del-1',
    cityCode: 'DEL',
    label: 'Connaught Place Gate 4, New Delhi',
    lat: 28.6328,
    lng: 77.2197,
  },
  {
    id: 'lm-mum-1',
    cityCode: 'MUM',
    label: 'BKC Trade Centre, Mumbai',
    lat: 19.0653,
    lng: 72.8681,
  },
  {
    id: 'lm-chn-1',
    cityCode: 'CHN',
    label: 'Chennai Central Metro Forecourt',
    lat: 13.0823,
    lng: 80.2755,
  },
] as const;

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  autocomplete(query: string, cityCode?: string) {
    const q = query.trim().toLowerCase();
    return MOCK_LANDMARKS.filter((lm) => {
      if (cityCode && lm.cityCode !== cityCode.toUpperCase()) return false;
      return q.length === 0 || lm.label.toLowerCase().includes(q);
    }).slice(0, 8);
  }

  reverseGeocode(lat: number, lng: number) {
    const city = findServiceableCity({ lat, lng });
    return {
      lat,
      lng,
      serviceable: Boolean(city),
      cityCode: city?.code ?? null,
      cityName: city?.name ?? 'Outside Primary Zone',
      formattedAddress: city
        ? `Near ${city.name} (${lat.toFixed(4)}, ${lng.toFixed(4)})`
        : `Coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      provider: process.env.GEOCODER_PROVIDER ?? 'mock',
    };
  }

  estimateRoute(pickup: GeoPoint, destination: GeoPoint, stops: GeoPoint[] = []) {
    const waypoints = [pickup, ...stops, destination];
    const distanceKm = computeRouteDistanceKm(waypoints);
    const durationMinutes = estimateTravelDurationMinutes(distanceKm);
    const city = findServiceableCity(pickup);
    const previewTrack = generateSimulatedRouteTrack(pickup, destination, 6);

    return {
      distanceKm,
      durationMinutes,
      waypoints,
      previewTrack,
      serviceableCity: city ? { code: city.code, name: city.name } : null,
      attribution: 'OpenStreetMap-compatible routing estimate',
    };
  }

  async findNearbyDrivers(lat: number, lng: number, radiusKm = 5) {
    if (this.prisma.isConnected()) {
      const drivers = await this.prisma.driverProfile.findMany({
        where: { isOnline: true, isAvailable: true, kycStatus: 'VERIFIED' },
        take: 12,
      });
      return drivers
        .filter((d) => d.currentLat !== null && d.currentLng !== null)
        .map((d) => ({
          driverId: d.id,
          lat: d.currentLat!,
          lng: d.currentLng!,
          rating: d.rating,
          isSimulated: false,
        }));
    }

    // Deterministic simulated nearby drivers for offline dev/testing
    return [
      {
        driverId: 'sim-drv-1',
        lat: Number((lat + 0.0042).toFixed(6)),
        lng: Number((lng + 0.0035).toFixed(6)),
        rating: 4.9,
        radiusKm,
        isSimulated: true,
      },
      {
        driverId: 'sim-drv-2',
        lat: Number((lat - 0.0031).toFixed(6)),
        lng: Number((lng + 0.0051).toFixed(6)),
        rating: 4.8,
        radiusKm,
        isSimulated: true,
      },
    ];
  }

  listZones() {
    return SERVICEABLE_CITIES.map((c) => ({
      code: c.code,
      name: c.name,
      state: c.state,
      center: c.center,
      radiusKm: c.radiusKm,
    }));
  }

  getWellLitHubs(lat: number, lng: number) {
    return findNearestWellLitHubs({ lat, lng }, 3);
  }
}
