import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriMap } from '../index.js';

vi.mock('leaflet', () => {
  const layerMock = {
    addTo: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
  };
  return {
    map: vi.fn(() => ({
      fitBounds: vi.fn(),
      remove: vi.fn(),
    })),
    tileLayer: vi.fn(() => layerMock),
    circleMarker: vi.fn(() => layerMock),
    circle: vi.fn(() => layerMock),
    polyline: vi.fn(() => layerMock),
  };
});

describe('@yatri/ui YatriMap', () => {
  it('renders accessible map region with OpenStreetMap attribution and simulated GPS badge', () => {
    render(
      <YatriMap
        ariaLabel="Live Bengaluru ride map"
        markers={[
          {
            id: 'pickup',
            point: { lat: 12.9716, lng: 77.5946 },
            label: 'MG Road',
            kind: 'pickup',
          },
          {
            id: 'drv-1',
            point: { lat: 12.975, lng: 77.6 },
            label: 'Captain #101',
            kind: 'driver',
            isSimulated: true,
          },
        ]}
        routePoints={[
          { lat: 12.9716, lng: 77.5946 },
          { lat: 12.9352, lng: 77.6245 },
        ]}
      />,
    );

    expect(screen.getByRole('region', { name: 'Live Bengaluru ride map' })).toBeInTheDocument();
    expect(screen.getByText('OpenStreetMap')).toBeInTheDocument();
    expect(screen.getByText('Simulated GPS (1)')).toBeInTheDocument();
  });
});
