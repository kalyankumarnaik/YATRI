import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AdminProviders } from '@/components/AdminProviders';
import { AdminShell } from '@/components/AdminShell';
import AdminOverviewPage from '@/app/page';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

vi.mock('leaflet', () => {
  const layerMock = { addTo: vi.fn().mockReturnThis(), bindPopup: vi.fn().mockReturnThis() };
  return {
    map: vi.fn(() => ({ fitBounds: vi.fn(), remove: vi.fn() })),
    tileLayer: vi.fn(() => layerMock),
    circleMarker: vi.fn(() => layerMock),
    circle: vi.fn(() => layerMock),
    polyline: vi.fn(() => layerMock),
  };
});

describe('Admin Enterprise Portal Overview', () => {
  it('renders AdminShell navigation, KPI summary cards, charts, heatmap, and zone performance table', () => {
    render(
      <AdminProviders>
        <AdminShell>
          <AdminOverviewPage />
        </AdminShell>
      </AdminProviders>,
    );

    expect(screen.getByText(/Enterprise Platform Overview/i)).toBeInTheDocument();
    expect(screen.getByText(/Gross Ride Volume/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Captain KYC Queue/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Service Zone Operational Performance/i)).toBeInTheDocument();
  });
});
