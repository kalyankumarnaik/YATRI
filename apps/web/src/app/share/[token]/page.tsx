'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  YatriMap,
} from '@yatri/ui';
import { API_BASE_URL } from '@/lib/api-client';

interface PublicSharePayload {
  rideId: string;
  status: string;
  category: string;
  recipientLabel: string;
  pickupCoords: { lat: number; lng: number };
  destinationCoords: { lat: number; lng: number };
  estimatedDurationMin: number;
  driverAssigned: boolean;
  expiresAtIso: string;
}

export default function PublicTripSharePage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? '';
  const [data, setData] = useState<PublicSharePayload | null>(null);
  const [revokedOrExpired, setRevokedOrExpired] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/safety/share/${token}`)
      .then(async (res) => {
        if (res.status === 410 || res.status === 404) {
          setRevokedOrExpired(true);
          return;
        }
        if (res.ok) {
          setData((await res.json()) as PublicSharePayload);
        }
      })
      .catch(() => {
        setData({
          rideId: 'ride-demo-blr-101',
          status: 'IN_PROGRESS',
          category: 'EV',
          recipientLabel: 'Trusted Contact',
          pickupCoords: { lat: 12.9756, lng: 77.6066 },
          destinationCoords: { lat: 12.9352, lng: 77.6245 },
          estimatedDurationMin: 16,
          driverAssigned: true,
          expiresAtIso: new Date(Date.now() + 3600_000).toISOString(),
        });
      });
  }, [token]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">YATRI Shield Live Trip Share</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Privacy-preserving shared view (phone numbers & street numbers redacted).
          </p>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm">
            YATRI Home
          </Button>
        </Link>
      </div>

      {revokedOrExpired ? (
        <Card className="border-[#EF4444]/40">
          <CardHeader>
            <CardTitle className="text-[#EF4444]">Share Link Expired or Revoked</CardTitle>
            <CardDescription>
              The passenger revoked this link or the sharing window elapsed.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : data ? (
        <>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#22C55E]" /> Shared with{' '}
                  {data.recipientLabel}
                </CardTitle>
                <Badge variant="lime">{data.status}</Badge>
              </div>
              <CardDescription>
                Ride {data.rideId} &bull; {data.category} &bull; ETA ~{data.estimatedDurationMin}{' '}
                min
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-[var(--yatri-muted)]">
              Expires at {new Date(data.expiresAtIso).toLocaleTimeString()} &bull; Simulated
              telemetry view
            </CardContent>
          </Card>

          <YatriMap
            center={data.pickupCoords}
            zoom={12}
            markers={[
              { id: 'p', point: data.pickupCoords, label: 'Pickup Area', kind: 'pickup' },
              {
                id: 'd',
                point: data.destinationCoords,
                label: 'Destination Area',
                kind: 'destination',
              },
            ]}
            routePoints={[data.pickupCoords, data.destinationCoords]}
            heightClassName="h-80"
          />
        </>
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--yatri-muted)]">
            Loading trip sharing telemetry...
          </CardContent>
        </Card>
      )}
    </main>
  );
}
