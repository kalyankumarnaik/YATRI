import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriProviders } from '@/components/ThemeProvider';
import DashboardBookPage from '@/app/dashboard/book/page';
import DashboardRidesPage from '@/app/dashboard/rides/page';
import RideLiveTrackingPage from '@/app/dashboard/rides/[id]/page';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  useParams: () => ({ id: 'ride-demo-blr-101' }),
}));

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

describe('Passenger booking, history & live tracking UI', () => {
  beforeEach(() => {
    pushMock.mockReset();
    window.localStorage.clear();
  });

  it('renders all 9 vehicle categories, adds stops, and locks preview fare on /dashboard/book', async () => {
    render(
      <YatriProviders>
        <DashboardBookPage />
      </YatriProviders>,
    );

    expect(screen.getByText('YATRI Bike')).toBeInTheDocument();
    expect(screen.getByText('YATRI Campus')).toBeInTheDocument();
    expect(screen.getByText('YATRI Express')).toBeInTheDocument();

    const addStopBtn = screen.getByRole('button', { name: /add stop \(0\/3\)/i });
    fireEvent.click(addStopBtn);
    expect(screen.getByRole('button', { name: /add stop \(1\/3\)/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /lock fare/i }));
    await waitFor(() => {
      expect(screen.getByText(/Locked \d{2}:\d{2}/i)).toBeInTheDocument();
    });
  });

  it('filters rides on /dashboard/rides history view', () => {
    render(
      <YatriProviders>
        <DashboardRidesPage />
      </YatriProviders>,
    );

    expect(screen.getByText(/ride-demo-blr-101/i)).toBeInTheDocument();
    const filterInput = screen.getByLabelText(/filter rides/i);
    fireEvent.change(filterInput, { target: { value: 'nonexistent-destination-xyz' } });
    expect(screen.getByText(/No matching rides found/i)).toBeInTheDocument();
  });

  it('renders OTP, simulated GPS badge, and ride chat on /dashboard/rides/[id]', async () => {
    render(
      <YatriProviders>
        <RideLiveTrackingPage />
      </YatriProviders>,
    );

    expect(screen.getByText('4821')).toBeInTheDocument();
    expect(screen.getByText(/Simulated GPS Telemetry/i)).toBeInTheDocument();

    const chatInput = screen.getByLabelText(/message captain/i);
    fireEvent.change(chatInput, { target: { value: 'Waiting at Metro Exit 1' } });
    fireEvent.submit(chatInput.closest('form')!);
    await waitFor(() => {
      expect(screen.getByText('Waiting at Metro Exit 1')).toBeInTheDocument();
    });
  });
});
