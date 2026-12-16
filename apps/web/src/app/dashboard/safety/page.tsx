'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Link2Off,
  MoonStar,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  Label,
  YatriMap,
  useToast,
} from '@yatri/ui';
import { apiRequest } from '@/lib/api-client';

const WELL_LIT_HUBS = [
  { id: 'hub-1', name: 'MG Road Metro Gate 2 Safe Zone', lat: 12.9756, lng: 77.6066 },
  { id: 'hub-2', name: 'Indiranagar 100ft Rd Police Kiosk', lat: 12.9784, lng: 77.6408 },
];

export default function DashboardSafetyPage() {
  const { pushToast } = useToast();
  const [sosConfirmOpen, setSosConfirmOpen] = useState(false);
  const [sosLogged, setSosLogged] = useState<string | null>(null);
  const [nightCheckInStatus, setNightCheckInStatus] = useState<'NONE' | 'SAFE' | 'NEED_SUPPORT'>(
    'NONE',
  );
  const [recipientLabel, setRecipientLabel] = useState('Mom');
  const [activeShareToken, setActiveShareToken] = useState<string | null>(null);
  const [shareRevoked, setShareRevoked] = useState(false);

  const handleTriggerSos = async () => {
    let refId = `inc-sim-${Date.now().toString().slice(-6)}`;
    try {
      const res = await apiRequest<{ id: string }>('/safety/incidents', {
        method: 'POST',
        body: JSON.stringify({
          rideId: 'ride-demo-blr-101',
          alertType: 'SOS',
          severity: 'CRITICAL',
          description: 'Passenger triggered YATRI Shield SOS via dashboard',
          lat: 12.9756,
          lng: 77.6066,
        }),
      });
      refId = res.id;
    } catch {
      // Offline preview continues cleanly
    }

    setSosLogged(refId);
    setSosConfirmOpen(false);
    pushToast({
      title: 'Simulated SOS Dispatch Logged',
      description: `Reference ${refId}. Simulated escalation only (no real 112 connection).`,
      tone: 'info',
    });
  };

  const handleCreateShareLink = async () => {
    let token = `simshare-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const res = await apiRequest<{ token: string }>('/safety/share', {
        method: 'POST',
        body: JSON.stringify({
          rideId: 'ride-demo-blr-101',
          ttlMinutes: 120,
          recipientLabel: recipientLabel || 'Trusted Contact',
        }),
      });
      token = res.token;
    } catch {
      // Offline preview generates share token cleanly
    }
    setActiveShareToken(token);
    setShareRevoked(false);
    pushToast({
      title: 'Expiring Trip Share Created',
      description: `Privacy-safe link valid for 120 minutes.`,
      tone: 'success',
    });
  };

  const handleRevokeShare = async () => {
    if (!activeShareToken) return;
    try {
      await apiRequest(`/safety/share/${activeShareToken}/revoke`, { method: 'POST' });
    } catch {
      // Offline revocation updates local state
    }
    setShareRevoked(true);
    pushToast({
      title: 'Trip Share Revoked',
      description: 'Public live share link is immediately disabled.',
      tone: 'info',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">YATRI Shield & NightGuard Safety</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Expiring trip sharing, late-night check-ins, well-lit hubs, and simulated incident
            escalation.
          </p>
        </div>
        <Badge variant="warning">Simulated Safety Service (No 112 Link)</Badge>
      </div>

      <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-xs text-[var(--yatri-fg)]">
        <strong>Important Safety Disclosure:</strong> YATRI Shield SOS and trusted-contact alerts on
        this platform are <strong>simulated software safety workflows</strong>. Always dial{' '}
        <strong>112</strong> directly in any real-world emergency.
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <Card className="border-[#EF4444]/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#EF4444]">
                <ShieldAlert className="h-5 w-5" /> YATRI Shield SOS (Simulated Dispatch)
              </CardTitle>
              <CardDescription>
                Triggers a high-priority safety incident audit log and alerts YATRI Safety Support.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                type="button"
                variant="danger"
                className="w-full"
                onClick={() => setSosConfirmOpen(true)}
              >
                Trigger Simulated SOS Alert
              </Button>
              {sosLogged && (
                <p className="rounded-xl bg-[#EF4444]/10 p-3 text-xs text-[#EF4444]">
                  Simulated incident <strong>{sosLogged}</strong> recorded and flagged for support
                  review.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-[#7965F5]" /> Live Privacy-Preserving Trip Share
              </CardTitle>
              <CardDescription>
                Generates an expiring, revocable public view hiding passenger phone & home details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <div className="flex-1">
                  <Label htmlFor="share-recipient" className="sr-only">
                    Trusted Contact Label
                  </Label>
                  <Input
                    id="share-recipient"
                    value={recipientLabel}
                    onChange={(e) => setRecipientLabel(e.target.value)}
                    placeholder="Trusted contact label (e.g. Mom)"
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => void handleCreateShareLink()}
                >
                  Generate Share Link
                </Button>
              </div>

              {activeShareToken && (
                <div className="space-y-2 rounded-xl border border-[var(--yatri-border)] p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs">/share/{activeShareToken}</span>
                    <Badge variant={shareRevoked ? 'error' : 'success'}>
                      {shareRevoked ? 'Revoked' : 'Active (120m)'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/share/${activeShareToken}`}>
                      <Button type="button" variant="outline" size="sm">
                        <ExternalLink className="h-3.5 w-3.5" /> Open Public Share View
                      </Button>
                    </Link>
                    {!shareRevoked && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => void handleRevokeShare()}
                      >
                        <Link2Off className="h-3.5 w-3.5" /> Revoke Now
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MoonStar className="h-5 w-5 text-[#C4FA45]" /> YATRI NightGuard Check-in
              </CardTitle>
              <CardDescription>
                Equal non-discriminatory late-night safety monitoring (22:00–05:00 local).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setNightCheckInStatus('SAFE');
                  pushToast({ title: 'NightGuard Check-in: SAFE', tone: 'success' });
                }}
              >
                <CheckCircle2 className="h-4 w-4" /> I am Safe
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setNightCheckInStatus('NEED_SUPPORT');
                  pushToast({ title: 'Safety Support Pinged (Simulated)', tone: 'info' });
                }}
              >
                Request Safety Callback
              </Button>
              {nightCheckInStatus !== 'NONE' && (
                <Badge variant={nightCheckInStatus === 'SAFE' ? 'success' : 'warning'}>
                  Latest: {nightCheckInStatus}
                </Badge>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <YatriMap
            center={{ lat: 12.976, lng: 77.62 }}
            zoom={13}
            markers={WELL_LIT_HUBS.map((h) => ({
              id: h.id,
              point: { lat: h.lat, lng: h.lng },
              label: h.name,
              kind: 'safe-hub' as const,
            }))}
            heightClassName="h-80"
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lightbulb className="h-4 w-4 text-[#C4FA45]" /> Well-Lit Recommended Pickup Hubs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {WELL_LIT_HUBS.map((h) => (
                <div key={h.id} className="rounded-xl border border-[var(--yatri-border)] p-3">
                  <p className="font-medium">{h.name}</p>
                  <p className="text-xs text-[var(--yatri-muted)]">
                    Coordinates: {h.lat}, {h.lng}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={sosConfirmOpen}
        title="Trigger Simulated YATRI Shield SOS?"
        description="This logs a simulated emergency safety escalation with YATRI Safety Support. It does not place a call to public 112 services."
        confirmLabel="Log Simulated SOS"
        variant="danger"
        onConfirm={() => void handleTriggerSos()}
        onCancel={() => setSosConfirmOpen(false)}
      />
    </div>
  );
}
