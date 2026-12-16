'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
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

interface FleetVehicleRow extends Record<string, unknown> {
  id: string;
  registration: string;
  category: string;
  model: string;
  assignedDriver: string;
  insuranceExpiry: string;
  activeLabel: string;
}

export default function FleetVehiclesPage() {
  const { pushToast } = useToast();
  const [vehicles, setVehicles] = useState<FleetVehicleRow[]>([
    {
      id: 'veh-1',
      registration: 'KA05EV9001',
      category: 'EV',
      model: 'MG ZS EV (2025)',
      assignedDriver: 'Vikram S.',
      insuranceExpiry: '2026-12-27',
      activeLabel: 'ACTIVE',
    },
    {
      id: 'veh-2',
      registration: 'KA05EV9002',
      category: 'EV',
      model: 'Tata Tigor EV (2025)',
      assignedDriver: 'Kiran M.',
      insuranceExpiry: '2028-04-15',
      activeLabel: 'ACTIVE',
    },
    {
      id: 'veh-3',
      registration: 'KA01AB4321',
      category: 'MINI',
      model: 'Maruti Swift CNG (2024)',
      assignedDriver: 'Unassigned',
      insuranceExpiry: '2027-09-10',
      activeLabel: 'MAINTENANCE',
    },
  ]);

  const [registration, setRegistration] = useState('KA05EV9099');
  const [model, setModel] = useState('Tata Punch EV (2026)');
  const [category, setCategory] = useState('EV');
  const [driver, setDriver] = useState('Kiran M.');
  const [expiry, setExpiry] = useState('2028-08-20');

  const handleAddVehicle = (e: FormEvent) => {
    e.preventDefault();
    const norm = registration.trim().toUpperCase();
    if (vehicles.some((v) => v.registration === norm)) {
      pushToast({
        title: 'Duplicate Registration',
        description: `${norm} already exists in your fleet inventory.`,
        tone: 'error',
      });
      return;
    }

    setVehicles((prev) => [
      {
        id: `veh-${Date.now()}`,
        registration: norm,
        category,
        model: model.trim(),
        assignedDriver: driver,
        insuranceExpiry: expiry,
        activeLabel: 'ACTIVE',
      },
      ...prev,
    ]);
    pushToast({
      title: 'Vehicle Added to Fleet',
      description: `${norm} assigned to ${driver}.`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Vehicle Inventory & Driver Assignment</h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Manage vehicles, assign captains, and track upcoming commercial insurance renewals.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Register Vehicle in Organization</CardTitle>
          <CardDescription>Vehicles remain isolated to Deccan EV Partners.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddVehicle} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <Label htmlFor="veh-reg">Registration No.</Label>
              <Input
                id="veh-reg"
                value={registration}
                onChange={(e) => setRegistration(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="veh-cat">Category</Label>
              <Select id="veh-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="EV">YATRI EV</option>
                <option value="MINI">YATRI Mini</option>
                <option value="PRIME">YATRI Prime</option>
                <option value="XL">YATRI XL</option>
                <option value="AUTO">YATRI Auto</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="veh-model">Make & Model</Label>
              <Input id="veh-model" value={model} onChange={(e) => setModel(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="veh-driver">Assign Captain</Label>
              <Select id="veh-driver" value={driver} onChange={(e) => setDriver(e.target.value)}>
                <option value="Vikram S.">Vikram S.</option>
                <option value="Kiran M.">Kiran M.</option>
                <option value="Suresh K.">Suresh K.</option>
                <option value="Unassigned">Unassigned</option>
              </Select>
            </div>
            <div className="flex flex-col justify-end">
              <Label htmlFor="veh-expiry" className="sr-only">
                Insurance Expiry
              </Label>
              <Input
                id="veh-expiry"
                type="hidden"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
              />
              <Button type="submit" variant="primary">
                <Plus className="h-4 w-4" /> Add Vehicle
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Organization Vehicle Roster</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={vehicles}
            exportFileName="fleet-vehicles.csv"
            columns={[
              { key: 'registration', header: 'Registration', sortable: true },
              { key: 'category', header: 'Category', sortable: true },
              { key: 'model', header: 'Model' },
              { key: 'assignedDriver', header: 'Assigned Captain', sortable: true },
              {
                key: 'insuranceExpiry',
                header: 'Insurance Expiry',
                render: (row) => (
                  <span className="inline-flex items-center gap-1.5">
                    {String(row.insuranceExpiry)}
                    {String(row.insuranceExpiry).startsWith('2026-12') && (
                      <Badge variant="warning">
                        <AlertTriangle className="h-3 w-3" /> Due
                      </Badge>
                    )}
                  </span>
                ),
              },
              {
                key: 'activeLabel',
                header: 'Status',
                render: (row) => (
                  <Badge variant={row.activeLabel === 'ACTIVE' ? 'success' : 'warning'}>
                    {String(row.activeLabel)}
                  </Badge>
                ),
              },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
