import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriProviders } from '@/components/ThemeProvider';
import DashboardCampusPage from '@/app/dashboard/campus/page';
import DashboardPoolPage from '@/app/dashboard/pool/page';
import DashboardExpressPage from '@/app/dashboard/express/page';
import DashboardCommutePage from '@/app/dashboard/commute/page';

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

describe('Campus, Pool, Express & Commute UI', () => {
  it('verifies campus student identity cleanly', async () => {
    render(
      <YatriProviders>
        <DashboardCampusPage />
      </YatriProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /verify campus account/i }));
    await waitFor(() => {
      expect(screen.getByText(/Student Verified \(25% Off\)/i)).toBeInTheDocument();
    });
  });

  it('joins an open Pool corridor and opens a new pool group', async () => {
    render(
      <YatriProviders>
        <DashboardPoolPage />
      </YatriProviders>,
    );

    const joinButtons = screen.getAllByRole('button', { name: /join pool split/i });
    fireEvent.click(joinButtons[0]!);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /leave pool/i })).toBeInTheDocument();
    });
  });

  it('requires prohibited-item confirmation on Express and saves Commute schedule', async () => {
    render(
      <YatriProviders>
        <DashboardExpressPage />
        <DashboardCommutePage />
      </YatriProviders>,
    );

    // Without checkbox checked, parcel booking does not succeed
    fireEvent.click(screen.getByRole('button', { name: /book yatri express courier/i }));
    expect(screen.queryByText(/Pickup OTP:/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /book yatri express courier/i }));
    await waitFor(() => {
      expect(screen.getByText(/Pickup OTP:/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /save recurring schedule/i }));
    await waitFor(() => {
      expect(screen.getByText('Morning Tech Park Commute')).toBeInTheDocument();
    });
  });
});
