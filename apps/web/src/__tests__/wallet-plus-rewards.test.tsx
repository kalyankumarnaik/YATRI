import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriProviders } from '@/components/ThemeProvider';
import DashboardWalletPage from '@/app/dashboard/wallet/page';
import DashboardPlusPage from '@/app/dashboard/plus/page';
import DashboardRewardsPage from '@/app/dashboard/rewards/page';

describe('Wallet, YATRI Plus & Rewards UI', () => {
  it('updates wallet balance cleanly on sandbox topup', async () => {
    render(
      <YatriProviders>
        <DashboardWalletPage />
      </YatriProviders>,
    );

    expect(screen.getAllByText(/₹485/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /top up wallet/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/₹985/).length).toBeGreaterThan(0);
    });
  });

  it('activates YATRI Plus pass and simulates ride credit redemption', async () => {
    render(
      <YatriProviders>
        <DashboardPlusPage />
      </YatriProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /activate yatri daily hop pass/i }));
    await waitFor(() => {
      expect(screen.getByText(/4 \/ 4 Credits Left/i)).toBeInTheDocument();
    });
  });

  it('redeems reward points and blocks self-referral claims', async () => {
    render(
      <YatriProviders>
        <DashboardRewardsPage />
      </YatriProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /convert to/i }));
    await waitFor(() => {
      expect(screen.getByText('240')).toBeInTheDocument();
    });

    const refInput = screen.getByLabelText(/enter friend referral code/i);
    fireEvent.change(refInput, { target: { value: 'YATRI-9A4C2F' } });
    fireEvent.click(screen.getByRole('button', { name: /^claim$/i }));
    expect(screen.getByText('240')).toBeInTheDocument();
  });
});
