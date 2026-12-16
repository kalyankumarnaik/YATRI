import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { YatriProviders } from '@/components/ThemeProvider';
import DashboardAssistantPage from '@/app/dashboard/assistant/page';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe('YATRI AI Mobility Assistant UI', () => {
  it('handles example comparison & policy prompts and gates bookings via confirmation', async () => {
    render(
      <YatriProviders>
        <DashboardAssistantPage />
      </YatriProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /compare an auto and a cab/i }));
    await waitFor(() => {
      expect(screen.getByText(/COMPARE_MODES/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /confirm & open booking/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /explain my cancellation charges/i }));
    await waitFor(() => {
      expect(screen.getByText(/POLICY_EXPLANATION/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /confirm & open booking/i }));
    expect(pushMock).toHaveBeenCalledWith('/dashboard/book');
  });
});
