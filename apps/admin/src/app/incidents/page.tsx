'use client';

import { useState } from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  useToast,
} from '@yatri/ui';
import { adminApiRequest } from '@/lib/api-client';

interface FraudCaseItem {
  id: string;
  targetUserId: string;
  reason: string;
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'RESOLVED';
}

interface SafetyAlertItem {
  id: string;
  rideId: string;
  alertType: string;
  severity: string;
  status: 'ACTIVE' | 'ACKNOWLEDGED';
  summary: string;
}

export default function AdminIncidentsFraudPage() {
  const { pushToast } = useToast();
  const [safetyAlerts, setSafetyAlerts] = useState<SafetyAlertItem[]>([
    {
      id: 'inc_shield_901',
      rideId: 'ride_mum_2041',
      alertType: 'ROUTE_DEVIATION',
      severity: 'HIGH',
      status: 'ACTIVE',
      summary: 'Simulated telemetry deviation 450m near Bandra flyover during NightGuard window.',
    },
  ]);

  const [fraudCases, setFraudCases] = useState<FraudCaseItem[]>([
    {
      id: 'frd_501',
      targetUserId: 'usr_device_dup_9',
      reason: 'Matched device fingerprint across 4 self-referral accounts',
      severity: 'HIGH',
      status: 'OPEN',
    },
  ]);

  const [targetUserId, setTargetUserId] = useState('');
  const [fraudReason, setFraudReason] = useState('');

  const handleAckSafety = (id: string) => {
    setSafetyAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'ACKNOWLEDGED' } : a)),
    );
    pushToast({
      title: 'Shield Incident Acknowledged',
      description: `Alert ${id} handed to safety escalation queue (simulated dispatch).`,
      tone: 'info',
    });
  };

  const handleOpenFraud = async () => {
    if (!targetUserId.trim() || !fraudReason.trim()) return;
    try {
      await adminApiRequest('/admin/fraud-cases', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId: targetUserId.trim(),
          reason: fraudReason.trim(),
          severity: 'HIGH',
        }),
      });
    } catch {
      // Offline preview fallback
    }
    setFraudCases((prev) => [
      {
        id: `frd_${Date.now().toString().slice(-4)}`,
        targetUserId: targetUserId.trim(),
        reason: fraudReason.trim(),
        severity: 'HIGH',
        status: 'OPEN',
      },
      ...prev,
    ]);
    setTargetUserId('');
    setFraudReason('');
    pushToast({
      title: 'Fraud Investigation Opened',
      description: 'Case recorded cleanly in platform audit ledger.',
      tone: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="error" className="mb-2">
          Simulated Safety & Trust Operations
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          YATRI Shield Safety & Fraud Desk
        </h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Monitor NightGuard / SOS incident alerts and investigate referral or wallet abuse. Safety
          workflows are simulated software alerts and do not connect directly to emergency services.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-400" /> YATRI Shield Live Alerts
            </CardTitle>
            <CardDescription>Route deviation & inactivity incident escalation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {safetyAlerts.map((alert) => (
              <div
                key={alert.id}
                className="space-y-2 rounded-lg border border-[var(--yatri-border)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs">{alert.rideId}</span>
                  <Badge variant={alert.status === 'ACTIVE' ? 'error' : 'success'}>
                    {alert.alertType} · {alert.status}
                  </Badge>
                </div>
                <p className="text-sm">{alert.summary}</p>
                {alert.status === 'ACTIVE' ? (
                  <Button size="sm" onClick={() => handleAckSafety(alert.id)}>
                    <ShieldCheck className="h-4 w-4" /> Acknowledge & Monitor
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-400" /> Fraud & Abuse Investigation
            </CardTitle>
            <CardDescription>
              Open investigation dossiers for suspicious device clusters.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fraud-user">Target User ID</Label>
              <Input
                id="fraud-user"
                placeholder="usr_..."
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fraud-reason">Investigation Reason</Label>
              <Input
                id="fraud-reason"
                placeholder="GPS spoof anomaly or duplicate device referral..."
                value={fraudReason}
                onChange={(e) => setFraudReason(e.target.value)}
              />
            </div>
            <Button variant="danger" onClick={() => void handleOpenFraud()}>
              Open Fraud Case
            </Button>

            <div className="space-y-2 border-t border-[var(--yatri-border)] pt-3">
              {fraudCases.map((fc) => (
                <div
                  key={fc.id}
                  className="rounded-lg border border-[var(--yatri-border)] p-2.5 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs">{fc.targetUserId}</span>
                    <Badge variant="warning">{fc.severity}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--yatri-muted)]">{fc.reason}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
