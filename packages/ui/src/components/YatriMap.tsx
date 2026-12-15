'use client';

import { useEffect, useRef } from 'react';
import type { Map as LeafletMap } from 'leaflet';
import type { GeoPoint } from '@yatri/types';
import { cn } from '../lib/cn.js';

export interface MapMarkerItem {
  id: string;
  point: GeoPoint;
  label: string;
  kind: 'pickup' | 'destination' | 'driver' | 'stop' | 'safe-hub' | 'heatmap';
  isSimulated?: boolean;
  intensity?: number;
}

export interface YatriMapProps {
  center?: GeoPoint;
  zoom?: number;
  markers?: readonly MapMarkerItem[];
  routePoints?: readonly GeoPoint[];
  heightClassName?: string;
  className?: string;
  ariaLabel?: string;
}

export function YatriMap({
  center = { lat: 12.9716, lng: 77.5946 },
  zoom = 12,
  markers = [],
  routePoints = [],
  heightClassName = 'h-80',
  className,
  ariaLabel = 'YATRI interactive route and vehicle map',
}: YatriMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    let mapInstance: LeafletMap | null = null;

    async function initMap() {
      if (!containerRef.current || typeof window === 'undefined') return;
      const L = await import('leaflet');
      if (!active || !containerRef.current) return;

      mapInstance = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapInstance);

      const boundsPoints: [number, number][] = [];

      for (const m of markers) {
        const coords: [number, number] = [m.point.lat, m.point.lng];
        boundsPoints.push(coords);

        if (m.kind === 'heatmap') {
          const intensity = Math.max(0.2, Math.min(1, m.intensity ?? 0.6));
          L.circle(coords, {
            radius: 750 * intensity + 250,
            color: '#C4FA45',
            fillColor: intensity > 0.7 ? '#EF4444' : '#7965F5',
            fillOpacity: 0.28,
            weight: 1,
          })
            .bindPopup(m.label)
            .addTo(mapInstance);
        } else {
          const color =
            m.kind === 'pickup'
              ? '#C4FA45'
              : m.kind === 'destination'
                ? '#7965F5'
                : m.kind === 'safe-hub'
                  ? '#22C55E'
                  : '#F59E0B';
          L.circleMarker(coords, {
            radius: m.kind === 'driver' ? 7 : 9,
            color: '#10151E',
            weight: 2,
            fillColor: color,
            fillOpacity: 0.95,
          })
            .bindPopup(m.isSimulated ? `${m.label} (Simulated GPS)` : m.label)
            .addTo(mapInstance);
        }
      }

      if (routePoints.length >= 2) {
        const latLngs: [number, number][] = routePoints.map((p) => [p.lat, p.lng]);
        boundsPoints.push(...latLngs);
        L.polyline(latLngs, {
          color: '#C4FA45',
          weight: 4,
          opacity: 0.9,
        }).addTo(mapInstance);
      }

      if (boundsPoints.length >= 2) {
        mapInstance.fitBounds(boundsPoints, { padding: [28, 28] });
      }
    }

    void initMap();

    return () => {
      active = false;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [center.lat, center.lng, zoom, markers, routePoints]);

  const simulatedCount = markers.filter((m) => m.isSimulated).length;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-[var(--yatri-border)] bg-[#10151E]',
        heightClassName,
        className,
      )}
    >
      <div ref={containerRef} role="region" aria-label={ariaLabel} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-2 left-2 z-[400] flex flex-wrap gap-2">
        <span className="rounded-md bg-[#10151E]/85 px-2 py-0.5 text-[11px] text-[#F4F7FA]">
          OpenStreetMap
        </span>
        {simulatedCount > 0 && (
          <span className="rounded-md bg-[#F59E0B]/20 px-2 py-0.5 text-[11px] font-medium text-[#F59E0B]">
            Simulated GPS ({simulatedCount})
          </span>
        )}
      </div>
    </div>
  );
}
