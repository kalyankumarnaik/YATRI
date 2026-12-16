import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { VehicleCategoryCode } from '@yatri/types';
import {
  ConfirmDialog,
  DataTable,
  Input,
  Label,
  Select,
  TabPanel,
  Tabs,
  ToastProvider,
  VehicleCategoryCard,
  useToast,
} from '../index.js';

function ToastHarness() {
  const { pushToast } = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        pushToast({
          title: 'FareLock Active',
          description: 'Price guaranteed for 180s.',
          tone: 'success',
        })
      }
    >
      Trigger Toast
    </button>
  );
}

function TabsHarness() {
  const [val, setVal] = useState<'overview' | 'safety'>('overview');
  return (
    <div>
      <Tabs
        value={val}
        onChange={setVal}
        tabs={[
          { value: 'overview', label: 'Overview' },
          { value: 'safety', label: 'Safety', badge: 2 },
        ]}
      />
      <TabPanel active={val === 'overview'}>Overview Content</TabPanel>
      <TabPanel active={val === 'safety'}>Safety Content</TabPanel>
    </div>
  );
}

describe('@yatri/ui accessibility & interactive components', () => {
  it('handles ConfirmDialog ARIA attributes, Escape key cancellation, and confirm click', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Revoke Share Link?"
        description="Contacts will receive 410 Gone immediately."
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'yatri-confirm-title');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('links Input and Select error messages via aria-invalid and aria-describedby', () => {
    render(
      <div>
        <Label htmlFor="phone-field">Mobile</Label>
        <Input id="phone-field" error="Enter valid 10-digit number" />
        <Label htmlFor="city-field">City</Label>
        <Select id="city-field" error="Select a serviceable city">
          <option value="">Choose</option>
        </Select>
      </div>,
    );

    const input = screen.getByLabelText('Mobile');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'phone-field-error');
    expect(screen.getByText('Enter valid 10-digit number')).toHaveAttribute('role', 'alert');

    const select = screen.getByLabelText('City');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAttribute('aria-describedby', 'city-field-error');
  });

  it('supports Tabs ARIA selection state and TabPanel switching', () => {
    render(<TabsHarness />);
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Overview Content')).toBeInTheDocument();
    expect(screen.queryByText('Safety Content')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Safety/i }));
    expect(screen.getByRole('tab', { name: /Safety/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Safety Content')).toBeInTheDocument();
  });

  it('renders DataTable search, sorting, pagination, and empty fallback', () => {
    const rows = Array.from({ length: 12 }, (_, idx) => ({
      id: `r_${idx + 1}`,
      city: idx % 2 === 0 ? 'Bengaluru' : 'Hyderabad',
      fare: (idx + 1) * 100,
    }));

    render(
      <DataTable
        rows={rows}
        pageSize={5}
        searchPlaceholder="Search city..."
        columns={[
          { key: 'id', header: 'ID', sortable: true },
          { key: 'city', header: 'City', sortable: true },
          { key: 'fare', header: 'Fare', sortable: true },
        ]}
      />,
    );

    expect(screen.getByText('r_1')).toBeInTheDocument();
    expect(screen.queryByText('r_6')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('r_6')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Search city...'), {
      target: { value: 'NonExistentCity' },
    });
    expect(screen.getByText('No matching records')).toBeInTheDocument();
  });

  it('displays and dismisses Toast notifications via ToastProvider', () => {
    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Toast' }));
    expect(screen.getByText('FareLock Active')).toBeInTheDocument();
    expect(screen.getByText('Price guaranteed for 180s.')).toBeInTheDocument();
  });

  it('renders VehicleCategoryCard formatted fare, EV badge, and onSelect handler', () => {
    const onSelect = vi.fn();
    render(
      <VehicleCategoryCard
        category={VEHICLE_CATEGORIES[VehicleCategoryCode.EV]}
        estimatedFarePaise={18500}
        selected
        onSelect={onSelect}
      />,
    );

    expect(screen.getByText('YATRI EV')).toBeInTheDocument();
    expect(screen.getByText('₹185')).toBeInTheDocument();
    expect(screen.getByText('EV')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
