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
  pointToSegmentDistanceKm,
} from '../index.js';

describe('@yatri/geospatial', () => {
  const mgRoad = { lat: 12.9756, lng: 77.6066 };
  const indiranagar = { lat: 12.9784, lng: 77.6408 };
  const koramangala = { lat: 12.9352, lng: 77.6245 };

  it('computes Haversine distances including zero self-distance and route totals', () => {
    expect(haversineDistanceKm(mgRoad, mgRoad)).toBe(0);
    const dist = haversineDistanceKm(mgRoad, indiranagar);
    expect(dist).toBeGreaterThan(3.0);
    expect(dist).toBeLessThan(4.5);

    const multiStop = computeRouteDistanceKm([mgRoad, indiranagar, koramangala]);
    expect(multiStop).toBeGreaterThan(dist);
    expect(computeRouteDistanceKm([mgRoad])).toBe(0);
    expect(computeRouteDistanceKm([])).toBe(0);
  });

  it('estimates travel durations safely including low speeds and zero distance', () => {
    expect(estimateTravelDurationMinutes(0, 24)).toBe(1);
    expect(estimateTravelDurationMinutes(12, 24)).toBe(30);
    expect(estimateTravelDurationMinutes(2, 2)).toBeGreaterThan(2); // clamped speed floor 8 km/h
  });

  it('evaluates point-in-polygon service boundaries and rejects degenerate polygons', () => {
    const box = [
      { lat: 12.9, lng: 77.5 },
      { lat: 13.05, lng: 77.5 },
      { lat: 13.05, lng: 77.7 },
      { lat: 12.9, lng: 77.7 },
    ];
    expect(pointInPolygon(mgRoad, box)).toBe(true);
    expect(pointInPolygon({ lat: 19.07, lng: 72.87 }, box)).toBe(false);
    expect(pointInPolygon(mgRoad, [mgRoad, indiranagar])).toBe(false);
  });

  it('discovers serviceable cities across India and returns null outside coverage', () => {
    expect(findServiceableCity(mgRoad)?.code).toBe('BLR');
    expect(findServiceableCity({ lat: 17.385, lng: 78.4867 })?.code).toBe('HYD');
    expect(findServiceableCity({ lat: 0.0, lng: 0.0 })).toBeNull();
  });

  it('sorts NightGuard nearest well-lit safe hubs by proximity', () => {
    const hubs = findNearestWellLitHubs(mgRoad, 2);
    expect(hubs).toHaveLength(2);
    expect(hubs[0]!.distanceKm).toBeLessThanOrEqual(hubs[1]!.distanceKm);
  });

  it('handles zero-length segments and multi-segment route deviation detection', () => {
    expect(pointToSegmentDistanceKm(mgRoad, mgRoad, mgRoad)).toBe(0);
    expect(detectRouteDeviation(mgRoad, [], 0.5)).toEqual({ deviated: false, deviationKm: 0 });
    expect(detectRouteDeviation(indiranagar, [mgRoad], 0.5).deviated).toBe(true);

    const onSecondLeg = { lat: 12.9568, lng: 77.6326 };
    expect(
      detectRouteDeviation(onSecondLeg, [mgRoad, indiranagar, koramangala], 0.5).deviated,
    ).toBe(false);

    const offRoute = { lat: 13.02, lng: 77.62 };
    const alert = detectRouteDeviation(offRoute, [mgRoad, indiranagar], 0.5);
    expect(alert.deviated).toBe(true);
    expect(alert.deviationKm).toBeGreaterThan(4);
  });

  it('generates simulated GPS telemetry tracks tagged isSimulated=true with clamped step count', () => {
    const track = generateSimulatedRouteTrack(mgRoad, koramangala, 5);
    expect(track).toHaveLength(5);
    expect(track[0]!.progressPct).toBe(0);
    expect(track[4]!.progressPct).toBe(100);
    expect(track.every((p) => p.isSimulated)).toBe(true);

    const minTrack = generateSimulatedRouteTrack(mgRoad, koramangala, 1);
    expect(minTrack).toHaveLength(2);
  });
});
