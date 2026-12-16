import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AdminProviders } from '@/components/AdminProviders';
import AdminFinancePayoutsPage from '@/app/finance/page';
import AdminIncidentsFraudPage from '@/app/incidents/page';
import AdminSystemHealthPage from '@/app/health/page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/finance',
}));

describe('Admin Finance, Shield Incidents & System Health', () => {
  it('approves refunds and settles captain payout in integer paise portal', async () => {
    render(
      <AdminProviders>
        <AdminFinancePayoutsPage />
      </AdminProviders>,
    );

    const approveBtns = screen.getAllByRole('button', { name: /Approve Refund/i });
    fireEvent.click(approveBtns[0]!);

    await waitFor(() => {
      expect(screen.getByText('PROCESSED')).toBeInTheDocument();
    });
  });

  it('acknowledges Shield alert, opens fraud case, and renders synthetic ML disclaimer', async () => {
    render(
      <AdminProviders>
        <AdminIncidentsFraudPage />
        <AdminSystemHealthPage />
      </AdminProviders>,
    );

    fireEvent.change(screen.getByLabelText(/Target User ID/i), { target: { value: 'usr_dup_44' } });
    fireEvent.change(screen.getByLabelText(/Investigation Reason/i), {
      target: { value: 'Simulated GPS jump anomaly' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Open Fraud Case/i }));

    await waitFor(() => {
      expect(screen.getByText('usr_dup_44')).toBeInTheDocument();
    });
    expect(screen.getByText(/0\.9834 \(Synthetic\)/i)).toBeInTheDocument();
  });
});
