import Link from 'next/link';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { VEHICLE_CATEGORY_LIST } from '@yatri/config';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function ServicesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-12 sm:px-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <Badge variant="lime">9 Specialized Categories</Badge>
            <h1 className="font-display text-4xl font-bold tracking-tight">YATRI Services</h1>
            <p className="text-sm text-[var(--yatri-muted)]">
              Every category enforces independent integer-paise pricing, capacity limits, vehicle
              compliance requirements, and service restrictions.
            </p>
          </div>
          <Link href="/book">
            <Button>Estimate &amp; Book Ride</Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {VEHICLE_CATEGORY_LIST.map((cat) => (
            <Card key={cat.code} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{cat.name}</CardTitle>
                  <Badge variant={cat.isElectricPreferred ? 'success' : 'violet'}>
                    {cat.capacity} {cat.capacity === 1 ? 'seat' : 'seats'}
                  </Badge>
                </div>
                <CardDescription>{cat.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--yatri-surface-elevated)] p-3">
                  <div>
                    <span className="text-[var(--yatri-muted)]">Base Fare</span>
                    <p className="font-semibold text-[#C4FA45]">
                      {formatInrFromPaise(cat.baseFarePaise)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--yatri-muted)]">Per km / min</span>
                    <p className="font-semibold">
                      {formatInrFromPaise(cat.perKmPaise)} /{' '}
                      {formatInrFromPaise(cat.perMinutePaise)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--yatri-muted)]">Minimum Fare</span>
                    <p className="font-semibold">{formatInrFromPaise(cat.minimumFarePaise)}</p>
                  </div>
                  <div>
                    <span className="text-[var(--yatri-muted)]">Cancel Fee</span>
                    <p className="font-semibold">{formatInrFromPaise(cat.cancellationFeePaise)}</p>
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[var(--yatri-fg)]">Vehicle Requirements</p>
                  <ul className="mt-1 space-y-1 text-[var(--yatri-muted)]">
                    {cat.vehicleRequirements.map((req) => (
                      <li key={req} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-[var(--yatri-fg)]">Restrictions</p>
                  <ul className="mt-1 space-y-1 text-[var(--yatri-muted)]">
                    {cat.serviceRestrictions.map((res) => (
                      <li key={res} className="flex items-start gap-1.5">
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                        <span>{res}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
