'use client';

import { useEffect, useState } from 'react';
import { Download, RefreshCcw } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  StatCard,
  YatriMap,
  YatriMetricChart,
  useToast,
  type MapMarkerItem,
} from '@yatri/ui';
import { formatInrFromPaise } from '@yatri/utils/currency';
import { toCsv } from '@yatri/utils/csv';
import { adminApiRequest } from '@/lib/api-client';

interface OverviewPayload {
  totalUsers: number;
  totalDrivers: number;
  pendingKyc: number;
  activeRides: number;
  completedRides: number;
  cancelledRides: number;
  grossVolumePaise: number;
  platformCommissionPaise: number;
  activeSubscriptions: number;
  openTickets: number;
  openSafetyIncidents: number;
  serviceableCities: number;
}

interface ZoneMetricRow extends Record<string, unknown> {
  zoneId: string;
  city: string;
  zoneName: string;
  ridesCompleted: number;
  acceptancePct: number;
  avgSurgeLabel: string;
  carbonSavedKg: number;
}

const DEFAULT_OVERVIEW: OverviewPayload = {
  totalUsers: 1480,
  totalDrivers: 312,
  pendingKyc: 6,
  activeRides: 29,
  completedRides: 9120,
  cancelledRides: 245,
  grossVolumePaise: 14_820_500,
  platformCommissionPaise: 2_223_075,
  activeSubscriptions: 194,
  openTickets: 7,
  openSafetyIncidents: 2,
  serviceableCities: 4,
};

const REVENUE_TREND_DATA = [
  { day: 'Mon', revenueInr: 18500, commissionInr: 2775 },
  { day: 'Tue', revenueInr: 20400, commissionInr: 3060 },
  { day: 'Wed', revenueInr: 22100, commissionInr: 3315 },
  { day: 'Thu', revenueInr: 21700, commissionInr: 3255 },
  { day: 'Fri', revenueInr: 26800, commissionInr: 4020 },
  { day: 'Sat', revenueInr: 29400, commissionInr: 4410 },
  { day: 'Sun', revenueInr: 24900, commissionInr: 3735 },
];

const CATEGORY_DEMAND_DATA = [
  { category: 'BIKE', rides: 3240 },
  { category: 'AUTO', rides: 2410 },
  { category: 'EV', rides: 1490 },
  { category: 'MINI', rides: 1080 },
  { category: 'CAMPUS', rides: 860 },
  { category: 'EXPRESS', rides: 520 },
];

const HEATMAP_CORRIDORS: MapMarkerItem[] = [
  {
    id: 'hm-indiranagar',
    point: { lat: 12.9784, lng: 77.6408 },
    label: 'Indiranagar Peak Corridor (Demand 0.88)',
    kind: 'heatmap',
    intensity: 0.88,
  },
  {
    id: 'hm-koramangala',
    point: { lat: 12.9352, lng: 77.6245 },
    label: 'Koramangala Campus Hub (Demand 0.82)',
    kind: 'heatmap',
    intensity: 0.82,
  },
  {
    id: 'hm-kempegowda',
    point: { lat: 13.1986, lng: 77.7066 },
    label: 'BLR Airport Express (Demand 0.74)',
    kind: 'heatmap',
    intensity: 0.74,
  },
];

const ZONE_METRICS: ZoneMetricRow[] = [
  {
    zoneId: 'blr-central',
    city: 'Bengaluru',
    zoneName: 'Central & Indiranagar',
    ridesCompleted: 3420,
    acceptancePct: 92,
    avgSurgeLabel: '1.15x',
    carbonSavedKg: 482,
  },
  {
    zoneId: 'blr-ecity',
    city: 'Bengaluru',
    zoneName: 'Electronic City Tech Corridor',
    ridesCompleted: 2180,
    acceptancePct: 89,
    avgSurgeLabel: '1.22x',
    carbonSavedKg: 356,
  },
  {
    zoneId: 'del-ncr',
    city: 'Delhi NCR',
    zoneName: 'Connaught Place & Gurugram',
    ridesCompleted: 1940,
    acceptancePct: 87,
    avgSurgeLabel: '1.18x',
    carbonSavedKg: 294,
  },
  {
    zoneId: 'hyd-hitec',
    city: 'Hyderabad',
    zoneName: 'HITEC City & Gachibowli',
    ridesCompleted: 1580,
    acceptancePct: 91,
    avgSurgeLabel: '1.10x',
    carbonSavedKg: 241,
  },
];

export default function AdminOverviewPage() {
  const { pushToast } = useToast();
  const [overview, setOverview] = useState<OverviewPayload>(DEFAULT_OVERVIEW);
  const [sourceMode, setSourceMode] = useState<'LIVE' | 'PREVIEW'>('PREVIEW');

  const refreshOverview = async () => {
    try {
      const data = await adminApiRequest<OverviewPayload>('/admin/overview');
      setOverview(data);
      setSourceMode('LIVE');
    } catch {
      setSourceMode('PREVIEW');
    }
  };

  useEffect(() => {
    void refreshOverview();
  }, []);

  const handleExportCsv = () => {
    const csv = toCsv(ZONE_METRICS, [
      'zoneId',
      'city',
      'zoneName',
      'ridesCompleted',
      'acceptancePct',
      'avgSurgeLabel',
      'carbonSavedKg',
    ]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'yatri-admin-zone-report.csv';
    link.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Zone KPI Report Exported',
      description: 'Formula-safe CSV downloaded.',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant={sourceMode === 'LIVE' ? 'success' : 'violet'}>
              {sourceMode === 'LIVE' ? 'Live API Telemetry' : 'Sandbox Operational Preview'}
            </Badge>
            <Badge variant="default">{overview.serviceableCities} Serviceable Cities</Badge>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Enterprise Platform Overview
          </h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Real-time marketplace liquidity, captain compliance, integer-paise settlement totals,
            and corridor demand density.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void refreshOverview()}>
            <RefreshCcw className="h-4 w-4" /> Refresh KPIs
          </Button>
          <Button size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" /> Export Zone CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gross Ride Volume"
          value={formatInrFromPaise(overview.grossVolumePaise)}
          delta={`Commission: ${formatInrFromPaise(overview.platformCommissionPaise)}`}
          deltaTone="lime"
        />
        <StatCard
          label="Active / Completed Rides"
          value={`${overview.activeRides} / ${overview.completedRides.toLocaleString('en-IN')}`}
          delta={`${overview.cancelledRides} cancelled`}
          deltaTone="success"
        />
        <StatCard
          label="Captains & Pending KYC"
          value={`${overview.totalDrivers} Captains`}
          delta={`${overview.pendingKyc} awaiting review`}
          deltaTone={overview.pendingKyc > 0 ? 'warning' : 'success'}
        />
        <StatCard
          label="Safety & Support Queue"
          value={`${overview.openSafetyIncidents} Incidents`}
          delta={`${overview.openTickets} open tickets · ${overview.activeSubscriptions} Plus plans`}
          deltaTone={overview.openSafetyIncidents > 0 ? 'error' : 'success'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <YatriMetricChart
          title="Weekly Marketplace Volume vs Platform Commission (INR)"
          description="Settled integer-paise ledger converted for executive reporting."
          data={REVENUE_TREND_DATA}
          xKey="day"
          yKey="revenueInr"
          secondaryKey="commissionInr"
          kind="area"
        />
        <YatriMetricChart
          title="Ride Distribution by YATRI Vehicle Category"
          description="Completed trip volume across multi-modal urban mobility categories."
          data={CATEGORY_DEMAND_DATA}
          xKey="category"
          yKey="rides"
          kind="bar"
        />
      </div>

      <div className="rounded-2xl border border-[var(--yatri-border)] bg-[var(--yatri-surface)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Urban Demand Heatmap (Synthetic / Model-Assisted)
            </h2>
            <p className="text-xs text-[var(--yatri-muted)]">
              Corridor intensity informs YATRI SmartDemand zone recommendations and bounded surge
              controls (capped 1.0x–2.0x).
            </p>
          </div>
          <Badge variant="violet">Bengaluru Hub Preview</Badge>
        </div>
        <YatriMap
          center={{ lat: 12.9716, lng: 77.6245 }}
          zoom={11}
          markers={HEATMAP_CORRIDORS}
          heightClassName="h-72"
          ariaLabel="YATRI demand heatmap across urban zones"
        />
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--yatri-border)] bg-[var(--yatri-surface)] p-5">
        <div>
          <h2 className="font-display text-lg font-semibold">
            Service Zone Operational Performance
          </h2>
          <p className="text-xs text-[var(--yatri-muted)]">
            Filterable city corridor metrics with formula-safe CSV export.
          </p>
        </div>
        <DataTable
          rows={ZONE_METRICS}
          searchPlaceholder="Search city or zone..."
          exportFileName="yatri-zone-performance.csv"
          columns={[
            { key: 'city', header: 'City', sortable: true },
            { key: 'zoneName', header: 'Service Zone', sortable: true },
            { key: 'ridesCompleted', header: 'Completed Rides', sortable: true },
            { key: 'acceptancePct', header: 'Acceptance %', sortable: true },
            { key: 'avgSurgeLabel', header: 'Avg Surge' },
            { key: 'carbonSavedKg', header: 'Est. CO2 Saved (kg)', sortable: true },
          ]}
        />
      </div>
    </div>
  );
}
