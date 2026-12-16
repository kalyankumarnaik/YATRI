import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { FleetProviders } from '@/components/FleetProviders';
import FleetOverviewPage from '@/app/page';
import FleetVehiclesPage from '@/app/vehicles/page';
import FleetMaintenancePage from '@/app/maintenance/page';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

describe('@yatri/fleet dashboard', () => {
  it('renders fleet utilization KPIs and adds a vehicle to inventory', () => {
    render(
      <FleetProviders>
        <FleetOverviewPage />
        <FleetVehiclesPage />
      </FleetProviders>,
    );

    expect(screen.getByText(/Fleet Operations Overview/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export fleet csv/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add vehicle/i }));
    expect(screen.getByText('KA05EV9099')).toBeInTheDocument();
  });

  it('logs new EV charging and maintenance expenses', () => {
    render(
      <FleetProviders>
        <FleetMaintenancePage />
      </FleetProviders>,
    );

    const detailInput = screen.getByLabelText(/service \/ station note/i);
    fireEvent.change(detailInput, { target: { value: '60kW Koramangala Swap Charge' } });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(screen.getByText('60kW Koramangala Swap Charge')).toBeInTheDocument();
  });
});
