import { SERVICEABLE_CITIES, type ServiceableCity } from '@yatri/config';
import type { GeoPoint } from '@yatri/types';

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Number((EARTH_RADIUS_KM * c).toFixed(3));
}

export function computeRouteDistanceKm(points: readonly GeoPoint[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineDistanceKm(points[i - 1]!, points[i]!);
  }
  return Number(total.toFixed(3));
}

export function estimateTravelDurationMinutes(distanceKm: number, avgUrbanSpeedKmh = 24): number {
  if (distanceKm <= 0) return 1;
  return Math.max(2, Math.round((distanceKm / Math.max(8, avgUrbanSpeedKmh)) * 60));
}

export function pointInPolygon(point: GeoPoint, polygon: readonly GeoPoint[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]!.lng;
    const yi = polygon[i]!.lat;
    const xj = polygon[j]!.lng;
    const yj = polygon[j]!.lat;

    const intersect =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findServiceableCity(point: GeoPoint): ServiceableCity | null {
  for (const city of SERVICEABLE_CITIES) {
    if (haversineDistanceKm(point, city.center) <= city.radiusKm) {
      return city;
    }
  }
  return null;
}

export function findNearestWellLitHubs(point: GeoPoint, limit = 3) {
  const city = findServiceableCity(point) ?? SERVICEABLE_CITIES[0]!;
  return [...city.nightGuardSafeHubs]
    .map((hub) => ({
      ...hub,
      cityName: city.name,
      distanceKm: haversineDistanceKm(point, hub),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

/**
 * Computes minimum distance from point P to line segment AB using local equirectangular projection.
 */
export function pointToSegmentDistanceKm(p: GeoPoint, a: GeoPoint, b: GeoPoint): number {
  const refLatRad = toRadians((a.lat + b.lat) / 2);
  const kmPerLat = 111.32;
  const kmPerLng = 111.32 * Math.cos(refLatRad);

  const ax = a.lng * kmPerLng;
  const ay = a.lat * kmPerLat;
  const bx = b.lng * kmPerLng;
  const by = b.lat * kmPerLat;
  const px = p.lng * kmPerLng;
  const py = p.lat * kmPerLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Number(Math.hypot(px - projX, py - projY).toFixed(3));
}

export function detectRouteDeviation(
  currentPosition: GeoPoint,
  plannedRoute: readonly GeoPoint[],
  thresholdKm = 0.75,
): { deviated: boolean; deviationKm: number } {
  if (plannedRoute.length === 0) {
    return { deviated: false, deviationKm: 0 };
  }
  if (plannedRoute.length === 1) {
    const dist = haversineDistanceKm(currentPosition, plannedRoute[0]!);
    return { deviated: dist > thresholdKm, deviationKm: dist };
  }
  let minKm = Number.POSITIVE_INFINITY;
  for (let i = 1; i < plannedRoute.length; i += 1) {
    const d = pointToSegmentDistanceKm(currentPosition, plannedRoute[i - 1]!, plannedRoute[i]!);
    if (d < minKm) minKm = d;
  }
  return {
    deviated: minKm > thresholdKm,
    deviationKm: Number(minKm.toFixed(3)),
  };
}

export function generateSimulatedRouteTrack(
  start: GeoPoint,
  end: GeoPoint,
  steps = 8,
): Array<GeoPoint & { isSimulated: true; progressPct: number }> {
  const count = Math.max(2, steps);
  const points: Array<GeoPoint & { isSimulated: true; progressPct: number }> = [];
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    points.push({
      lat: Number((start.lat + (end.lat - start.lat) * t).toFixed(6)),
      lng: Number((start.lng + (end.lng - start.lng) * t).toFixed(6)),
      isSimulated: true,
      progressPct: Math.round(t * 100),
    });
  }
  return points;
}
