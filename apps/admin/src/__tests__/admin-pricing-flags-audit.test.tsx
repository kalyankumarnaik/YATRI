import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AdminProviders } from '@/components/AdminProviders';
import AdminPricingZonesPage from '@/app/pricing/page';
import AdminFlagsPromosPage from '@/app/flags/page';
import AdminAuditLogsPage from '@/app/audit/page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/pricing',
}));

describe('Admin Pricing, Feature Flags, Promos & Audit Logs', () => {
  it('publishes bounded pricing override rule clamped to <= 20000 bps', async () => {
    render(
      <AdminProviders>
        <AdminPricingZonesPage />
      </AdminProviders>,
    );

    fireEvent.change(screen.getByLabelText(/Rule Name/i), {
      target: { value: 'BLR Festival Surge Cap' },
    });
    fireEvent.change(screen.getByLabelText(/Surge Multiplier/i), {
      target: { value: '25000' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Publish Pricing Rule/i }));

    await waitFor(() => {
      expect(screen.getByText(/BLR Festival Surge Cap/i)).toBeInTheDocument();
      expect(screen.getAllByText('2.00x').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('creates promo code and filters immutable audit log table', async () => {
    render(
      <AdminProviders>
        <AdminFlagsPromosPage />
        <AdminAuditLogsPage />
      </AdminProviders>,
    );

    fireEvent.change(screen.getByLabelText(/Promo Code/i), { target: { value: 'EVWEEK' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Promo Code/i }));
    await waitFor(() => {
      expect(screen.getByText('EVWEEK')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Filter audit action or entity/i), {
      target: { value: 'PRICING_RULE_CREATED' },
    });
    expect(screen.getByText(/Published bounded surge cap 1\.60x/i)).toBeInTheDocument();
  });
});
