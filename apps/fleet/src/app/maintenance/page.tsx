'use client';

import { useState, type FormEvent } from 'react';
import { BatteryCharging, Wrench } from 'lucide-react';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataTable,
  Input,
  Label,
  Select,
  useToast,
} from '@yatri/ui';

interface ExpenseLogRow extends Record<string, unknown> {
  id: string;
  vehicleReg: string;
  kind: string;
  detail: string;
  costInr: string;
  dateIso: string;
}

export default function FleetMaintenancePage() {
  const { pushToast } = useToast();
  const [logs, setLogs] = useState<ExpenseLogRow[]>([
    {
      id: 'log-1',
      vehicleReg: 'KA05EV9001',
      kind: 'EV_CHARGING',
      detail: '38 kWh Fast DC Charge — BESCOM Indiranagar',
      costInr: formatInrFromPaise(45_600),
      dateIso: '2026-12-15',
    },
    {
      id: 'log-2',
      vehicleReg: 'KA01AB4321',
      kind: 'MAINTENANCE',
      detail: 'Brake Pad & Tyre Alignment Service',
      costInr: formatInrFromPaise(320_000),
      dateIso: '2026-12-14',
    },
  ]);

  const [vehicleReg, setVehicleReg] = useState('KA05EV9001');
  const [energyType, setEnergyType] = useState('EV_CHARGING');
  const [detail, setDetail] = useState('42 kWh BESCOM DC Fast Charge');
  const [costRupees, setCostRupees] = useState('520');

  const handleRecordEntry = (e: FormEvent) => {
    e.preventDefault();
    const costPaise = Math.round(Number(costRupees) * 100);
    if (!Number.isFinite(costPaise) || costPaise <= 0) {
      pushToast({
        title: 'Invalid Cost',
        description: 'Enter a positive INR amount.',
        tone: 'error',
      });
      return;
    }

    setLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        vehicleReg,
        kind: energyType,
        detail: detail.trim(),
        costInr: formatInrFromPaise(costPaise),
        dateIso: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    pushToast({
      title: 'Expense / Maintenance Recorded',
      description: `${vehicleReg} logged ${formatInrFromPaise(costPaise)}.`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Maintenance, Fuel & EV Charging Ledger</h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Track scheduled preventive servicing alongside CNG, petrol, diesel, and EV DC fast
          charging costs.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BatteryCharging className="h-5 w-5 text-[#22C55E]" /> Log Maintenance or Charging
            Expense
          </CardTitle>
          <CardDescription>
            Records use exact integer paise conversions and export cleanly to CSV.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRecordEntry} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <Label htmlFor="exp-veh">Vehicle</Label>
              <Select
                id="exp-veh"
                value={vehicleReg}
                onChange={(e) => setVehicleReg(e.target.value)}
              >
                <option value="KA05EV9001">KA05EV9001 (MG ZS EV)</option>
                <option value="KA05EV9002">KA05EV9002 (Tigor EV)</option>
                <option value="KA01AB4321">KA01AB4321 (Swift CNG)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="exp-kind">Type</Label>
              <Select
                id="exp-kind"
                value={energyType}
                onChange={(e) => setEnergyType(e.target.value)}
              >
                <option value="EV_CHARGING">EV Charging</option>
                <option value="CNG">CNG Fuel</option>
                <option value="PETROL">Petrol / Diesel</option>
                <option value="MAINTENANCE">Scheduled Maintenance</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="exp-detail">Service / Station Note</Label>
              <Input id="exp-detail" value={detail} onChange={(e) => setDetail(e.target.value)} />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor="exp-cost">Cost (INR)</Label>
                <Input
                  id="exp-cost"
                  type="number"
                  min={1}
                  value={costRupees}
                  onChange={(e) => setCostRupees(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary">
                <Wrench className="h-4 w-4" /> Save
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Maintenance & Energy Ledger</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={logs}
            exportFileName="fleet-maintenance-expenses.csv"
            columns={[
              { key: 'dateIso', header: 'Date', sortable: true },
              { key: 'vehicleReg', header: 'Vehicle', sortable: true },
              {
                key: 'kind',
                header: 'Category',
                render: (row) => (
                  <Badge variant={row.kind === 'EV_CHARGING' ? 'success' : 'violet'}>
                    {String(row.kind)}
                  </Badge>
                ),
              },
              { key: 'detail', header: 'Details' },
              { key: 'costInr', header: 'Amount' },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
