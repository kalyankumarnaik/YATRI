'use client';

import { useState } from 'react';
import { Award, Leaf, Sparkles, TrainFront } from 'lucide-react';
import { CARBON_METHODOLOGY_DISCLOSURE } from '@yatri/config';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
  YatriMetricChart,
} from '@yatri/ui';

const MONTHLY_CARBON_TREND = [
  { month: 'Sep', savedGrams: 1850 },
  { month: 'Oct', savedGrams: 2420 },
  { month: 'Nov', savedGrams: 3190 },
  { month: 'Dec', savedGrams: 4120 },
];

export default function DashboardGreenPage() {
  const [preferEvDefault, setPreferEvDefault] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">YATRI Green Sustainability</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Modeled EV & Pool carbon emission savings, eco-badges, and Namma Metro connections.
          </p>
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-[var(--yatri-border)] px-3 py-2 text-sm">
          <input
            type="checkbox"
            checked={preferEvDefault}
            onChange={(e) => setPreferEvDefault(e.target.checked)}
          />
          Prefer YATRI EV in SmartMatch
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Estimated CO2e Avoided"
          value="11.58 kg"
          delta="Modeled vs petrol sedan baseline"
          deltaTone="success"
          icon={<Leaf className="h-4 w-4 text-[#22C55E]" />}
        />
        <StatCard
          label="Green Reward Points"
          value="232 pts"
          delta="2x multiplier on EV rides"
          deltaTone="lime"
          icon={<Sparkles className="h-4 w-4 text-[#C4FA45]" />}
        />
        <StatCard
          label="Achievements Earned"
          value="2 / 3"
          delta="Zero-Emission Rider unlocked"
          deltaTone="violet"
          icon={<Award className="h-4 w-4 text-[#7965F5]" />}
        />
      </div>

      <YatriMetricChart
        title="Monthly Modeled Carbon Savings Trend (grams CO2e)"
        description={CARBON_METHODOLOGY_DISCLOSURE.baselineDescription}
        data={MONTHLY_CARBON_TREND}
        xKey="month"
        yKey="savedGrams"
        kind="area"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrainFront className="h-5 w-5 text-[#7965F5]" /> Suggested Transit Connections
            </CardTitle>
            <CardDescription>
              Combine YATRI Bike / EV first-last mile hops with urban rail corridors.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3">
              <div>
                <p className="font-medium">MG Road Namma Metro (Purple Line)</p>
                <p className="text-xs text-[var(--yatri-muted)]">
                  Connect via YATRI EV &bull; ~14 min faster in peak hours
                </p>
              </div>
              <Badge variant="success">Supported</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3">
              <div>
                <p className="font-medium">HITEC City Metro (Blue Line)</p>
                <p className="text-xs text-[var(--yatri-muted)]">
                  Connect via YATRI Bike &bull; ~11 min faster
                </p>
              </div>
              <Badge variant="success">Supported</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Emission Factors & Disclosure</CardTitle>
            <CardDescription>Methodology transparency notice</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-[var(--yatri-muted)]">
            <p>{CARBON_METHODOLOGY_DISCLOSURE.baselineDescription}</p>
            <p>{CARBON_METHODOLOGY_DISCLOSURE.evAssumption}</p>
            <p className="rounded-lg bg-white/5 p-2 font-medium text-[var(--yatri-fg)]">
              {CARBON_METHODOLOGY_DISCLOSURE.measurementNotice}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
