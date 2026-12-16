import { describe, expect, it } from 'vitest';
import {
  computeRouteDistanceKm,
  detectRouteDeviation,
  estimateTravelDurationMinutes,
  findNearestWellLitHubs,
  findServiceableCity,
  generateSimulatedRouteTrack,
  haversineDistanceKm,
  pointInPolygon,
} from '../index.js';

describe('@yatri/geospatial', () => {
  const mgRoad = { lat: 12.9756, lng: 77.6066 };
  const indiranagar = { lat: 12.9784, lng: 77.6408 };
  const koramangala = { lat: 12.9352, lng: 77.6245 };

  it('computes realistic Haversine distances and travel durations', () => {
    const dist = haversineDistanceKm(mgRoad, indiranagar);
    expect(dist).toBeGreaterThan(3.0);
    expect(dist).toBeLessThan(4.5);

    const multiStop = computeRouteDistanceKm([mgRoad, indiranagar, koramangala]);
    expect(multiStop).toBeGreaterThan(dist);
    expect(estimateTravelDurationMinutes(12, 24)).toBe(30);
  });

  it('evaluates point-in-polygon service boundaries and city discovery', () => {
    const box = [
      { lat: 12.9, lng: 77.5 },
      { lat: 13.05, lng: 77.5 },
      { lat: 13.05, lng: 77.7 },
      { lat: 12.9, lng: 77.7 },
    ];
    expect(pointInPolygon(mgRoad, box)).toBe(true);
    expect(pointInPolygon({ lat: 19.07, lng: 72.87 }, box)).toBe(false);

    expect(findServiceableCity(mgRoad)?.code).toBe('BLR');
    expect(findNearestWellLitHubs(mgRoad, 2).length).toBe(2);
  });

  it('detects route deviations accurately', () => {
    const onRoute = { lat: 12.977, lng: 77.623 };
    const offRoute = { lat: 13.02, lng: 77.62 };

    expect(detectRouteDeviation(onRoute, [mgRoad, indiranagar], 0.5).deviated).toBe(false);
    const alert = detectRouteDeviation(offRoute, [mgRoad, indiranagar], 0.5);
    expect(alert.deviated).toBe(true);
    expect(alert.deviationKm).toBeGreaterThan(4);
  });

  it('generates simulated GPS track with explicit isSimulated flag', () => {
    const track = generateSimulatedRouteTrack(mgRoad, koramangala, 5);
    expect(track).toHaveLength(5);
    expect(track[0]!.progressPct).toBe(0);
    expect(track[4]!.progressPct).toBe(100);
    expect(track.every((p) => p.isSimulated)).toBe(true);
  });
});
