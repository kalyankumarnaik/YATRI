'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileText, RefreshCcw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  Input,
} from '@yatri/ui';
import { adminApiRequest } from '@/lib/api-client';

interface AuditRow extends Record<string, unknown> {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAtIso: string;
}

const DEMO_AUDITS: AuditRow[] = [
  {
    id: 'aud_001',
    actorId: 'usr_admin_1',
    action: 'DRIVER_KYC_APPROVED',
    entityType: 'DriverProfile',
    entityId: 'drv_kyc_189',
    summary: 'Approved commercial EV permit & DL Parivahan record',
    createdAtIso: '2026-12-16T06:40:00.000Z',
  },
  {
    id: 'aud_002',
    actorId: 'usr_admin_1',
    action: 'PRICING_RULE_CREATED',
    entityType: 'PricingRule',
    entityId: 'pr_blr_peak',
    summary: 'Published bounded surge cap 1.60x for BLR AUTO',
    createdAtIso: '2026-12-16T06:22:00.000Z',
  },
  {
    id: 'aud_003',
    actorId: 'usr_admin_1',
    action: 'USER_STATUS_CHANGED',
    entityType: 'User',
    entityId: 'usr_flagged_19',
    summary: 'Suspended account pending referral fingerprint investigation',
    createdAtIso: '2026-12-15T19:12:00.000Z',
  },
];

export default function AdminAuditLogsPage() {
  const [audits, setAudits] = useState<AuditRow[]>(DEMO_AUDITS);
  const [actionFilter, setActionFilter] = useState('');

  const syncAudits = async () => {
    try {
      const remote = await adminApiRequest<AuditRow[]>('/admin/audit-logs');
      if (Array.isArray(remote) && remote.length > 0) {
        setAudits(remote);
      }
    } catch {
      // Unauthenticated preview keeps demo audit records
    }
  };

  useEffect(() => {
    void syncAudits();
  }, []);

  const filtered = useMemo(() => {
    if (!actionFilter.trim()) return audits;
    const needle = actionFilter.trim().toLowerCase();
    return audits.filter(
      (a) =>
        a.action.toLowerCase().includes(needle) ||
        a.summary.toLowerCase().includes(needle) ||
        a.entityId.toLowerCase().includes(needle),
    );
  }, [audits, actionFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="default" className="mb-2">
            Append-Only Security Ledger
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Administrative Audit Logs
          </h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Every RBAC change, pricing update, KYC review, flag flip, and settlement decision is
            logged with actor ID and formula-safe CSV export.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void syncAudits()}>
          <RefreshCcw className="h-4 w-4" /> Sync Logs
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#7965F5]" /> Filter Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            aria-label="Filter audit action or entity"
            placeholder="Filter by action code (e.g. KYC, PRICING, USER)..."
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          />
        </CardContent>
      </Card>

      <DataTable
        rows={filtered}
        exportFileName="yatri-audit-logs.csv"
        searchPlaceholder="Search actor, entity, summary..."
        columns={[
          { key: 'createdAtIso', header: 'Timestamp', sortable: true },
          {
            key: 'action',
            header: 'Action',
            sortable: true,
            render: (row) => <Badge variant="violet">{row.action}</Badge>,
          },
          { key: 'entityType', header: 'Entity', sortable: true },
          { key: 'entityId', header: 'Target ID' },
          { key: 'summary', header: 'Summary' },
        ]}
      />
    </div>
  );
}
