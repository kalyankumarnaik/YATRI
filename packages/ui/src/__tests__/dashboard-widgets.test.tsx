import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { VehicleCategoryCode } from '@yatri/types';
import { DataTable, RoleShell, StatCard, VehicleCategoryCard } from '../index.js';

describe('@yatri/ui dashboard widgets', () => {
  it('filters and paginates DataTable rows', () => {
    const rows = [
      { id: 'R1', city: 'Bengaluru', fare: '₹140' },
      { id: 'R2', city: 'Hyderabad', fare: '₹220' },
      { id: 'R3', city: 'Pune', fare: '₹95' },
    ];
    render(
      <DataTable
        rows={rows}
        pageSize={2}
        columns={[
          { key: 'id', header: 'Ride ID', sortable: true },
          { key: 'city', header: 'City', sortable: true },
          { key: 'fare', header: 'Fare' },
        ]}
      />,
    );

    expect(screen.getByText('R1')).toBeInTheDocument();
    expect(screen.queryByText('R3')).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Pune' } });
    expect(screen.getByText('R3')).toBeInTheDocument();
    expect(screen.queryByText('R1')).not.toBeInTheDocument();
  });

  it('renders StatCard, RoleShell navigation, and VehicleCategoryCard', () => {
    const onSelect = vi.fn();
    render(
      <RoleShell
        roleLabel="Passenger"
        theme="dark"
        onToggleTheme={vi.fn()}
        navItems={[{ href: '/dashboard', label: 'Overview', active: true }]}
      >
        <StatCard label="Carbon Saved" value="4.2 kg" delta="+12%" />
        <VehicleCategoryCard
          category={VEHICLE_CATEGORIES[VehicleCategoryCode.EV]}
          estimatedFarePaise={12900}
          selected
          onSelect={onSelect}
        />
      </RoleShell>,
    );

    expect(screen.getByText('Carbon Saved')).toBeInTheDocument();
    expect(screen.getByText('YATRI EV')).toBeInTheDocument();
    expect(screen.getByText('₹129')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /YATRI EV/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
