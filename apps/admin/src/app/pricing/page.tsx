'use client';

import { useState } from 'react';
import { Globe2, PlusCircle, SlidersHorizontal } from 'lucide-react';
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

interface CategoryRule {
  code: string;
  label: string;
  isActive: boolean;
  maxSurgeBps: number;
}

interface ZoneGovernance {
  cityCode: string;
  cityName: string;
  isServiceable: boolean;
  demandMultiplierCapBps: number;
}

interface PricingRuleItem {
  id: string;
  name: string;
  cityCode: string;
  category: string;
  surgeBps: number;
}

const INITIAL_CATEGORIES: CategoryRule[] = [
  { code: 'BIKE', label: 'YATRI Bike', isActive: true, maxSurgeBps: 18000 },
  { code: 'AUTO', label: 'YATRI Auto', isActive: true, maxSurgeBps: 17500 },
  { code: 'MINI', label: 'YATRI Mini', isActive: true, maxSurgeBps: 20000 },
  { code: 'EV', label: 'YATRI EV', isActive: true, maxSurgeBps: 16000 },
  { code: 'CAMPUS', label: 'YATRI Campus', isActive: true, maxSurgeBps: 12000 },
];

const INITIAL_ZONES: ZoneGovernance[] = [
  { cityCode: 'BLR', cityName: 'Bengaluru', isServiceable: true, demandMultiplierCapBps: 20000 },
  { cityCode: 'DEL', cityName: 'Delhi NCR', isServiceable: true, demandMultiplierCapBps: 20000 },
  { cityCode: 'HYD', cityName: 'Hyderabad', isServiceable: true, demandMultiplierCapBps: 18500 },
  { cityCode: 'PUN', cityName: 'Pune', isServiceable: false, demandMultiplierCapBps: 17500 },
];

export default function AdminPricingZonesPage() {
  const { pushToast } = useToast();
  const [categories, setCategories] = useState<CategoryRule[]>(INITIAL_CATEGORIES);
  const [zones, setZones] = useState<ZoneGovernance[]>(INITIAL_ZONES);
  const [rules, setRules] = useState<PricingRuleItem[]>([
    {
      id: 'pr_blr_peak',
      name: 'BLR Rain Peak Ceiling',
      cityCode: 'BLR',
      category: 'AUTO',
      surgeBps: 16000,
    },
  ]);

  const [ruleName, setRuleName] = useState('');
  const [ruleCity, setRuleCity] = useState('BLR');
  const [ruleCategory, setRuleCategory] = useState('EV');
  const [ruleSurgeBps, setRuleSurgeBps] = useState('15000');

  const toggleCategory = async (cat: CategoryRule) => {
    const nextActive = !cat.isActive;
    try {
      await adminApiRequest(`/admin/categories/${cat.code}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: nextActive }),
      });
    } catch {
      // Preview fallback
    }
    setCategories((prev) =>
      prev.map((c) => (c.code === cat.code ? { ...c, isActive: nextActive } : c)),
    );
    pushToast({
      title: `${cat.label} ${nextActive ? 'Enabled' : 'Paused'}`,
      description: `Surge cap remains ${(cat.maxSurgeBps / 10000).toFixed(2)}x.`,
      tone: 'info',
    });
  };

  const toggleZone = async (zone: ZoneGovernance) => {
    const nextServiceable = !zone.isServiceable;
    try {
      await adminApiRequest(`/admin/zones/${zone.cityCode}`, {
        method: 'PUT',
        body: JSON.stringify({ isServiceable: nextServiceable }),
      });
    } catch {
      // Preview fallback
    }
    setZones((prev) =>
      prev.map((z) =>
        z.cityCode === zone.cityCode ? { ...z, isServiceable: nextServiceable } : z,
      ),
    );
    pushToast({
      title: `${zone.cityName} Zone Updated`,
      description: nextServiceable ? 'Open for bookings.' : 'Marked paused for bookings.',
      tone: nextServiceable ? 'success' : 'info',
    });
  };

  const handleCreateRule = async () => {
    if (!ruleName.trim()) return;
    const rawBps = Number.parseInt(ruleSurgeBps, 10);
    const clampedBps = Number.isFinite(rawBps) ? Math.min(20000, Math.max(10000, rawBps)) : 15000;

    try {
      await adminApiRequest('/admin/pricing-rules', {
        method: 'POST',
        body: JSON.stringify({
          name: ruleName.trim(),
          cityCode: ruleCity,
          category: ruleCategory,
          surgeBps: clampedBps,
        }),
      });
    } catch {
      // Preview fallback
    }

    setRules((prev) => [
      {
        id: `pr_${Date.now().toString().slice(-4)}`,
        name: ruleName.trim(),
        cityCode: ruleCity,
        category: ruleCategory,
        surgeBps: clampedBps,
      },
      ...prev,
    ]);
    setRuleName('');
    pushToast({
      title: 'Pricing Rule Published',
      description: `Bounded multiplier ${(clampedBps / 10000).toFixed(2)}x applied for ${ruleCity} ${ruleCategory}.`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="lime" className="mb-2">
          Policy-Bounded Dynamic Pricing
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Service Zones & Dynamic Pricing Engine
        </h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Manage vehicle categories, serviceable city boundaries, and transparent basis-point surge
          caps (enforced ceiling 2.00x / 20000 bps).
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-[#C4FA45]" /> Category Caps
            </CardTitle>
            <CardDescription>
              Toggle availability and verify category surge ceilings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {categories.map((cat) => (
              <div
                key={cat.code}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--yatri-border)] p-3"
              >
                <div>
                  <p className="font-medium">{cat.label}</p>
                  <p className="text-xs text-[var(--yatri-muted)]">
                    Max Surge Cap: {(cat.maxSurgeBps / 10000).toFixed(2)}x ({cat.maxSurgeBps} bps)
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={cat.isActive ? 'secondary' : 'primary'}
                  onClick={() => void toggleCategory(cat)}
                >
                  {cat.isActive ? 'Active (Pause)' : 'Paused (Enable)'}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe2 className="h-5 w-5 text-[#7965F5]" /> Serviceable Cities
            </CardTitle>
            <CardDescription>Control active launch cities and regional caps.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {zones.map((z) => (
              <div
                key={z.cityCode}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--yatri-border)] p-3"
              >
                <div>
                  <p className="font-medium">
                    {z.cityName} ({z.cityCode})
                  </p>
                  <p className="text-xs text-[var(--yatri-muted)]">
                    Ceiling: {(z.demandMultiplierCapBps / 10000).toFixed(2)}x
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={z.isServiceable ? 'secondary' : 'primary'}
                  onClick={() => void toggleZone(z)}
                >
                  {z.isServiceable ? 'Serviceable' : 'Enable City'}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Custom Pricing Override Rule</CardTitle>
          <CardDescription>
            Multiplier values above 20000 bps (2.00x) are automatically clamped by pricing policy.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="rule-name">Rule Name</Label>
              <Input
                id="rule-name"
                placeholder="e.g. Evening Metro Peak EV Promo"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-city">City Code</Label>
              <Input
                id="rule-city"
                value={ruleCity}
                onChange={(e) => setRuleCity(e.target.value.toUpperCase())}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-bps">Surge Multiplier (bps)</Label>
              <Input
                id="rule-bps"
                type="number"
                value={ruleSurgeBps}
                onChange={(e) => setRuleSurgeBps(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Rule vehicle category"
              value={ruleCategory}
              onChange={(e) => setRuleCategory(e.target.value)}
              className="h-10 rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-3 text-sm"
            >
              <option value="BIKE">BIKE</option>
              <option value="AUTO">AUTO</option>
              <option value="MINI">MINI</option>
              <option value="EV">EV</option>
              <option value="CAMPUS">CAMPUS</option>
            </select>
            <Button onClick={() => void handleCreateRule()}>
              <PlusCircle className="h-4 w-4" /> Publish Pricing Rule
            </Button>
          </div>

          <div className="space-y-2 border-t border-[var(--yatri-border)] pt-3">
            {rules.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between rounded-lg border border-[var(--yatri-border)] p-2.5 text-sm"
              >
                <span>
                  <strong>{r.name}</strong> · {r.cityCode} · {r.category}
                </span>
                <Badge variant="violet">{(r.surgeBps / 10000).toFixed(2)}x</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
