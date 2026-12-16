'use client';

import { useState, type FormEvent } from 'react';
import { ArrowDownToLine, IndianRupee, TrendingUp } from 'lucide-react';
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
  StatCard,
  YatriMetricChart,
  useToast,
} from '@yatri/ui';

interface PayoutRow extends Record<string, unknown> {
  referenceCode: string;
  settledAt: string;
  destination: string;
  amountInr: string;
  status: string;
}

const WEEKLY_EARNINGS_DATA = [
  { day: 'Mon', grossInr: 1450, netInr: 1232 },
  { day: 'Tue', grossInr: 1820, netInr: 1547 },
  { day: 'Wed', grossInr: 1690, netInr: 1436 },
  { day: 'Thu', grossInr: 2140, netInr: 1819 },
  { day: 'Fri', grossInr: 2560, netInr: 2176 },
  { day: 'Sat', grossInr: 2890, netInr: 2456 },
  { day: 'Sun', grossInr: 1920, netInr: 1632 },
];

export default function CaptainEarningsPage() {
  const { pushToast } = useToast();
  const [withdrawablePaise, setWithdrawablePaise] = useState(218_250);
  const [withdrawRupees, setWithdrawRupees] = useState('500');
  const [payouts, setPayouts] = useState<PayoutRow[]>([
    {
      referenceCode: 'YATRI-PAY-841201',
      settledAt: '2026-12-14',
      destination: 'HDFC ****9012',
      amountInr: '₹4,500.00',
      status: 'SETTLED',
    },
  ]);

  const handleRequestWithdrawal = (e: FormEvent) => {
    e.preventDefault();
    const amountPaise = Math.round(Number(withdrawRupees) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 10_000 || amountPaise > withdrawablePaise) {
      pushToast({
        title: 'Invalid Withdrawal Amount',
        description: 'Enter at least ₹100 within your withdrawable ledger balance.',
        tone: 'error',
      });
      return;
    }

    setWithdrawablePaise((prev) => prev - amountPaise);
    setPayouts((prev) => [
      {
        referenceCode: `YATRI-PAY-${String(Date.now()).slice(-6)}`,
        settledAt: new Date().toISOString().slice(0, 10),
        destination: 'HDFC ****9012',
        amountInr: formatInrFromPaise(amountPaise),
        status: 'SETTLED (Simulated)',
      },
      ...prev,
    ]);
    pushToast({
      title: 'Payout Processed',
      description: `${formatInrFromPaise(amountPaise)} settled to HDFC ****9012.`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Earnings, Commission & Payouts</h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Transparent 15% platform commission, incentive credits, and instant withdrawal ledger.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Weekly Gross"
          value={formatInrFromPaise(1_447_000)}
          delta="+14% vs prior week"
          deltaTone="lime"
          icon={<TrendingUp className="h-4 w-4 text-[#C4FA45]" />}
        />
        <StatCard
          label="Platform Commission (15%)"
          value={formatInrFromPaise(217_050)}
          delta="Audited bps deduction"
          deltaTone="violet"
        />
        <StatCard
          label="EV Green Incentives"
          value={formatInrFromPaise(25_000)}
          delta="Zero-tailpipe bonus"
          deltaTone="success"
        />
        <StatCard
          label="Withdrawable Balance"
          value={formatInrFromPaise(withdrawablePaise)}
          delta="Ready for UPI/Bank payout"
          deltaTone="lime"
          icon={<IndianRupee className="h-4 w-4 text-[#C4FA45]" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <YatriMetricChart
            title="Weekly Gross vs Net Captain Earnings (INR)"
            description="Sample simulated captain payout breakdown across days."
            data={WEEKLY_EARNINGS_DATA}
            xKey="day"
            yKey="grossInr"
            secondaryKey="netInr"
            kind="bar"
          />
        </div>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Request Instant Payout</CardTitle>
            <CardDescription>
              Settled to verified masked bank account HDFC ****9012 (Simulated sandbox).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRequestWithdrawal} className="space-y-4">
              <div>
                <Label htmlFor="withdraw-inr">Withdrawal Amount (INR)</Label>
                <Input
                  id="withdraw-inr"
                  type="number"
                  min={100}
                  step={50}
                  value={withdrawRupees}
                  onChange={(e) => setWithdrawRupees(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                <ArrowDownToLine className="h-4 w-4" /> Withdraw to HDFC ****9012
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payout History</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={payouts}
            exportFileName="captain-payouts.csv"
            columns={[
              { key: 'referenceCode', header: 'Reference', sortable: true },
              { key: 'settledAt', header: 'Date', sortable: true },
              { key: 'destination', header: 'Account' },
              { key: 'amountInr', header: 'Amount' },
              {
                key: 'status',
                header: 'Status',
                render: (row) => <Badge variant="success">{String(row.status)}</Badge>,
              },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}
