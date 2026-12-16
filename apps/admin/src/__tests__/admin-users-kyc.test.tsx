import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AdminProviders } from '@/components/AdminProviders';
import AdminUsersFleetsPage from '@/app/users/page';
import AdminKycQueuePage from '@/app/kyc/page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/users',
}));

describe('Admin Users, Fleets & KYC Governance Pages', () => {
  it('suspends and confirms user account state change via ConfirmDialog', async () => {
    render(
      <AdminProviders>
        <AdminUsersFleetsPage />
      </AdminProviders>,
    );

    expect(screen.getByText(/Platform Users & Fleet Partners/i)).toBeInTheDocument();
    expect(screen.getByText(/Deccan EV Partners Pvt Ltd/i)).toBeInTheDocument();

    const suspendBtns = screen.getAllByRole('button', { name: /Suspend/i });
    fireEvent.click(suspendBtns[0]!);

    expect(screen.getByText(/Suspend Platform Account\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Suspend/i }));

    await waitFor(() => {
      expect(screen.getByText('SUSPENDED')).toBeInTheDocument();
    });
  });

  it('approves captain KYC documents cleanly', async () => {
    render(
      <AdminProviders>
        <AdminKycQueuePage />
      </AdminProviders>,
    );

    expect(screen.getByText(/Captain KYC Review Queue/i)).toBeInTheDocument();
    const approveBtns = screen.getAllByRole('button', { name: /Approve KYC/i });
    fireEvent.click(approveBtns[0]!);

    await waitFor(() => {
      expect(screen.getByText('VERIFIED')).toBeInTheDocument();
    });
  });
});
