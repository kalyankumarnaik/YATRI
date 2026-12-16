import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
import { CaptainProviders } from '@/components/CaptainProviders';
import CaptainOperationsPage from '@/app/page';
import CaptainEarningsPage from '@/app/earnings/page';
import CaptainKycPage from '@/app/kyc/page';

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

describe('@yatri/captain dashboard', () => {
  it('supports accepting dispatch and OTP verification on CaptainOperationsPage', () => {
    render(
      <CaptainProviders>
        <CaptainOperationsPage />
      </CaptainProviders>,
    );

    expect(screen.getByText('ONLINE')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /accept ride/i }));
    fireEvent.click(screen.getByRole('button', { name: /mark arrived/i }));

    const otpInput = screen.getByLabelText(/passenger 4-digit otp/i);
    fireEvent.change(otpInput, { target: { value: '4821' } });
    fireEvent.click(screen.getByRole('button', { name: /start trip/i }));
    expect(screen.getByRole('button', { name: /complete trip/i })).toBeInTheDocument();
  });

  it('processes payout withdrawals and displays expiry badges on earnings/KYC pages', () => {
    render(
      <CaptainProviders>
        <CaptainEarningsPage />
        <CaptainKycPage />
      </CaptainProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /withdraw to hdfc/i }));
    expect(screen.getAllByText(/SETTLED/i).length).toBeGreaterThan(1);
    expect(screen.getByText(/Expiring Soon/i)).toBeInTheDocument();
  });
});
