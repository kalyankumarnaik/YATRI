'use client';

import { Activity, Car, Download, IndianRupee, Users } from 'lucide-react';
import { toCsv } from '@yatri/utils/csv';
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
  StatCard,
  YatriMetricChart,
  useToast,
} from '@yatri/ui';

interface DriverPerfRow extends Record<string, unknown> {
  driverName: string;
  vehicleReg: string;
  tripsCompleted: number;
  acceptancePct: number;
  revenueInr: string;
  status: string;
}

const REVENUE_TREND = [
  { week: 'W1', revenueInr: 42500, energyCostInr: 6800 },
  { week: 'W2', revenueInr: 49200, energyCostInr: 7200 },
  { week: 'W3', revenueInr: 53800, energyCostInr: 7900 },
  { week: 'W4', revenueInr: 61400, energyCostInr: 8450 },
];

const FLEET_DRIVERS: DriverPerfRow[] = [
  {
    driverName: 'Vikram S.',
    vehicleReg: 'KA05EV9001',
    tripsCompleted: 48,
    acceptancePct: 94,
    revenueInr: '₹32,400.00',
    status: 'ON_TRIP',
  },
  {
    driverName: 'Kiran M.',
    vehicleReg: 'KA05EV9002',
    tripsCompleted: 41,
    acceptancePct: 91,
    revenueInr: '₹27,900.00',
    status: 'AVAILABLE',
  },
  {
    driverName: 'Suresh K.',
    vehicleReg: 'KA01AB4321',
    tripsCompleted: 35,
    acceptancePct: 88,
    revenueInr: '₹21,350.00',
    status: 'MAINTENANCE',
  },
];

export default function FleetOverviewPage() {
  const { pushToast } = useToast();

  const handleDownloadCsvReport = () => {
    const csv = toCsv(FLEET_DRIVERS, [
      'driverName',
      'vehicleReg',
      'tripsCompleted',
      'acceptancePct',
      'revenueInr',
      'status',
    ]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'deccan-ev-fleet-operations.csv';
    link.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Operational Report Exported',
      description: 'Formula-safe CSV downloaded for Deccan EV Partners.',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Fleet Operations Overview</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Organization-isolated utilization, active vehicles, captain performance, and EV spend.
          </p>
        </div>
        <Button type="button" variant="primary" onClick={handleDownloadCsvReport}>
          <Download className="h-4 w-4" /> Export Fleet CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Fleet Vehicles"
          value="12"
          delta="10 active (83% utilization)"
          deltaTone="lime"
          icon={<Car className="h-4 w-4 text-[#C4FA45]" />}
        />
        <StatCard
          label="Assigned Captains"
          value="14"
          delta="91% avg acceptance"
          deltaTone="violet"
          icon={<Users className="h-4 w-4 text-[#7965F5]" />}
        />
        <StatCard
          label="Monthly Fleet Revenue"
          value={formatInrFromPaise(20_690_000)}
          delta="+16% vs prior month (simulated)"
          deltaTone="success"
          icon={<IndianRupee className="h-4 w-4 text-[#22C55E]" />}
        />
        <StatCard
          label="Safety & Incidents"
          value="0 Open"
          delta="2 routine services due"
          deltaTone="warning"
          icon={<Activity className="h-4 w-4 text-[#F59E0B]" />}
        />
      </div>

      <YatriMetricChart
        title="Weekly Fleet Revenue vs Energy / Charging Expense (INR)"
        description="Illustrative partner metrics scoped strictly to your fleet organization."
        data={REVENUE_TREND}
        xKey="week"
        yKey="revenueInr"
        secondaryKey="energyCostInr"
        kind="bar"
      />

      <Card>
        <CardHeader>
          <CardTitle>Driver Performance & Active Vehicle Roster</CardTitle>
          <CardDescription>
            Search, sort, and export org-scoped captain performance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={FLEET_DRIVERS}
            exportFileName="fleet-driver-performance.csv"
            columns={[
              { key: 'driverName', header: 'Captain', sortable: true },
              { key: 'vehicleReg', header: 'Vehicle Reg', sortable: true },
              { key: 'tripsCompleted', header: 'Trips', sortable: true },
              { key: 'acceptancePct', header: 'Acceptance %', sortable: true },
              { key: 'revenueInr', header: 'Revenue' },
              {
                key: 'status',
                header: 'Status',
                render: (row) => (
                  <Badge variant={row.status === 'MAINTENANCE' ? 'warning' : 'success'}>
                    {String(row.status)}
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
