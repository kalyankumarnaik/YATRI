import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriProviders } from '@/components/ThemeProvider';
import DashboardSafetyPage from '@/app/dashboard/safety/page';
import DashboardGreenPage from '@/app/dashboard/green/page';
import PublicTripSharePage from '@/app/share/[token]/page';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock('next/navigation', () => ({
  useParams: () => ({ token: 'demo-share-token' }),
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

describe('Safety, NightGuard, Trip Share & Green UI', () => {
  it('discloses simulated SOS workflow and creates/revokes trip share links', async () => {
    render(
      <YatriProviders>
        <DashboardSafetyPage />
      </YatriProviders>,
    );

    expect(screen.getByText(/simulated software safety workflows/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /generate share link/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /revoke now/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /revoke now/i }));
    await waitFor(() => {
      expect(screen.getByText('Revoked')).toBeInTheDocument();
    });
  });

  it('renders YATRI Green methodology disclosure and public trip share banner', async () => {
    render(
      <YatriProviders>
        <DashboardGreenPage />
        <PublicTripSharePage />
      </YatriProviders>,
    );

    expect(
      screen.getByText(/not laboratory or telematics tailpipe measurements/i),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/YATRI Shield Live Trip Share/i)).toBeInTheDocument();
    });
  });
});
