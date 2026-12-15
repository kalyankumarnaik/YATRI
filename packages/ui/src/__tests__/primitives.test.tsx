import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Label,
  Tabs,
  ToastProvider,
  useToast,
} from '../index.js';

function ToastTester() {
  const { pushToast } = useToast();
  return (
    <Button onClick={() => pushToast({ title: 'Ride Confirmed', tone: 'success' })}>Notify</Button>
  );
}

describe('@yatri/ui core primitives', () => {
  it('renders accessible Button loading and disabled states', () => {
    render(<Button isLoading>Booking...</Button>);
    const btn = screen.getByRole('button', { name: /booking/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('connects Input error message with aria-describedby and alert role', () => {
    render(
      <div>
        <Label htmlFor="pickup">Pickup</Label>
        <Input id="pickup" error="Pickup is required" />
      </div>,
    );
    const input = screen.getByLabelText('Pickup');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Pickup is required');
  });

  it('handles ConfirmDialog confirm and Escape key cancel', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Cancel ride?"
        description="Cancellation fee of ₹15 may apply."
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('switches tabs and announces toast notifications', () => {
    const onChange = vi.fn();
    render(
      <ToastProvider>
        <Tabs
          tabs={[
            { value: 'all', label: 'All Rides' },
            { value: 'ev', label: 'EV', badge: 2 },
          ]}
          value="all"
          onChange={onChange}
        />
        <ToastTester />
        <Badge variant="lime">YATRI Green</Badge>
        <EmptyState title="No rides" description="Book your first ride." />
        <ErrorState message="Network timeout" onRetry={onChange} />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('tab', { name: /EV/i }));
    expect(onChange).toHaveBeenCalledWith('ev');

    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(screen.getByRole('status')).toHaveTextContent('Ride Confirmed');
  });
});
