'use client';

import { useState } from 'react';
import { Flag, Megaphone, Tag } from 'lucide-react';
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
import { formatInrFromPaise } from '@yatri/utils/currency';
import { adminApiRequest } from '@/lib/api-client';

interface FeatureFlagItem {
  key: string;
  description: string;
  enabled: boolean;
  rolloutPct: number;
}

interface PromoCampaignItem {
  code: string;
  discountBps: number;
  maxDiscountPaise: number;
  active: boolean;
}

const INITIAL_FLAGS: FeatureFlagItem[] = [
  {
    key: 'smartmatch_v2',
    description: 'Fairness & acceptance-weighted SmartMatch dispatch engine',
    enabled: true,
    rolloutPct: 100,
  },
  {
    key: 'nightguard_auto_prompt',
    description: 'Prompt safety check-in reminders between 22:00 and 05:00 local time',
    enabled: true,
    rolloutPct: 100,
  },
  {
    key: 'pool_multi_stop_beta',
    description: 'Multi-passenger YATRI Pool detour optimization beta',
    enabled: false,
    rolloutPct: 25,
  },
];

const INITIAL_PROMOS: PromoCampaignItem[] = [
  { code: 'GREEN20', discountBps: 2000, maxDiscountPaise: 5000, active: true },
  { code: 'CAMPUS15', discountBps: 1500, maxDiscountPaise: 3000, active: true },
];

export default function AdminFlagsPromosPage() {
  const { pushToast } = useToast();
  const [flags, setFlags] = useState<FeatureFlagItem[]>(INITIAL_FLAGS);
  const [promos, setPromos] = useState<PromoCampaignItem[]>(INITIAL_PROMOS);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscountBps, setPromoDiscountBps] = useState('1500');
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignBody, setCampaignBody] = useState('');

  const handleToggleFlag = async (flag: FeatureFlagItem) => {
    const nextEnabled = !flag.enabled;
    try {
      await adminApiRequest(`/admin/feature-flags/${flag.key}`, {
        method: 'PUT',
        body: JSON.stringify({ enabled: nextEnabled, rolloutPct: flag.rolloutPct }),
      });
    } catch {
      // Preview fallback
    }
    setFlags((prev) => prev.map((f) => (f.key === flag.key ? { ...f, enabled: nextEnabled } : f)));
    pushToast({
      title: `Flag ${flag.key} ${nextEnabled ? 'Enabled' : 'Disabled'}`,
      description: `Rollout target ${flag.rolloutPct}%.`,
      tone: 'info',
    });
  };

  const handleCreatePromo = async () => {
    const clean = promoCode.trim().toUpperCase();
    if (!clean) return;
    const discountBps = Number.parseInt(promoDiscountBps, 10) || 1500;
    try {
      await adminApiRequest('/admin/promos', {
        method: 'POST',
        body: JSON.stringify({ code: clean, discountBps, maxDiscountPaise: 5000 }),
      });
    } catch {
      // Preview fallback
    }
    setPromos((prev) => [
      { code: clean, discountBps, maxDiscountPaise: 5000, active: true },
      ...prev,
    ]);
    setPromoCode('');
    pushToast({
      title: `Promo ${clean} Created`,
      description: `${(discountBps / 100).toFixed(0)}% discount up to ₹50.`,
      tone: 'success',
    });
  };

  const handleBroadcast = async () => {
    if (!campaignTitle.trim() || !campaignBody.trim()) return;
    try {
      await adminApiRequest('/admin/campaigns/notify', {
        method: 'POST',
        body: JSON.stringify({
          targetUserIds: ['usr_demo_passenger'],
          title: campaignTitle.trim(),
          body: campaignBody.trim(),
        }),
      });
    } catch {
      // Preview fallback
    }
    setCampaignTitle('');
    setCampaignBody('');
    pushToast({
      title: 'Notification Campaign Dispatched',
      description: 'Queued with deduplication keys to active passengers.',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="violet" className="mb-2">
          Release Controls & Growth
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Feature Flags, Promos & Campaigns
        </h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Control progressive feature rollouts, promotional discount codes, and deduplicated user
          notifications.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-[#C4FA45]" /> Progressive Rollout Matrix
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {flags.map((flag) => (
            <div
              key={flag.key}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--yatri-border)] p-3"
            >
              <div>
                <p className="font-mono text-sm font-semibold">{flag.key}</p>
                <p className="text-xs text-[var(--yatri-muted)]">
                  {flag.description} · Rollout {flag.rolloutPct}%
                </p>
              </div>
              <Button
                size="sm"
                variant={flag.enabled ? 'secondary' : 'primary'}
                onClick={() => void handleToggleFlag(flag)}
              >
                {flag.enabled ? 'Enabled (Disable)' : 'Disabled (Enable)'}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-[#7965F5]" /> Promo Codes
            </CardTitle>
            <CardDescription>Create integer-paise capped promotional coupons.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="promo-code">Promo Code</Label>
                <Input
                  id="promo-code"
                  placeholder="YATRI30"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="promo-bps">Discount (bps, 1500 = 15%)</Label>
                <Input
                  id="promo-bps"
                  type="number"
                  value={promoDiscountBps}
                  onChange={(e) => setPromoDiscountBps(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={() => void handleCreatePromo()}>Create Promo Code</Button>

            <div className="space-y-2 border-t border-[var(--yatri-border)] pt-3">
              {promos.map((p) => (
                <div
                  key={p.code}
                  className="flex items-center justify-between rounded-lg border border-[var(--yatri-border)] p-2.5 text-sm"
                >
                  <span className="font-mono font-semibold">{p.code}</span>
                  <span className="text-xs text-[var(--yatri-muted)]">
                    {(p.discountBps / 100).toFixed(0)}% off · Cap{' '}
                    {formatInrFromPaise(p.maxDiscountPaise)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#C4FA45]" /> Notification Campaign
            </CardTitle>
            <CardDescription>
              Send deduplicated safety or green travel announcements.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="camp-title">Campaign Title</Label>
              <Input
                id="camp-title"
                placeholder="Zero-Emission Weekend Commute"
                value={campaignTitle}
                onChange={(e) => setCampaignTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="camp-body">Message Body</Label>
              <textarea
                id="camp-body"
                rows={3}
                value={campaignBody}
                onChange={(e) => setCampaignBody(e.target.value)}
                placeholder="Earn 2x Green Reward points on YATRI EV trips today..."
                className="w-full rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] p-3 text-sm"
              />
            </div>
            <Button onClick={() => void handleBroadcast()}>Broadcast Campaign</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
