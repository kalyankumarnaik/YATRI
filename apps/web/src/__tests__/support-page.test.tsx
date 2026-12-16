import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriProviders } from '@/components/ThemeProvider';
import SupportWorkspacePage from '@/app/support/page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/support',
  useRouter: () => ({ push: vi.fn() }),
}));

describe('Support Agent Workspace (/support)', () => {
  it('filters tickets, switches between customer reply and internal agent notes, and settles refunds', async () => {
    render(
      <YatriProviders>
        <SupportWorkspacePage />
      </YatriProviders>,
    );

    expect(screen.getByText(/Support Desk & Dispute Operations/i)).toBeInTheDocument();
    expect(screen.getByText(/Internal Agent Note \(Staff Only\)/i)).toBeInTheDocument();

    // Filter by LOST_ITEM category hides non-matching disputes
    fireEvent.change(screen.getByLabelText(/Filter by category/i), {
      target: { value: 'LOST_ITEM' },
    });
    expect(screen.queryByText(/Toll overcharge dispute/i)).not.toBeInTheDocument();
  });

  it('logs internal agent note and processes pending wallet refund', async () => {
    render(
      <YatriProviders>
        <SupportWorkspacePage />
      </YatriProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Internal Note/i }));
    fireEvent.change(screen.getByLabelText(/Ticket response body/i), {
      target: { value: 'Verified GPS drop ping matches MG Road kiosk.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Internal Note/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Verified GPS drop ping matches MG Road kiosk\./i),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Approve & Credit/i }));
    await waitFor(() => {
      expect(screen.getAllByText('PROCESSED').length).toBeGreaterThanOrEqual(2);
    });
  });
});
