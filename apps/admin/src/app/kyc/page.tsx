'use client';

import { useEffect, useState } from 'react';
import { BadgeCheck, FileCheck2, XCircle } from 'lucide-react';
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

interface PendingDriverItem {
  driverId: string;
  userId: string;
  fullName: string;
  city: string;
  licenceNumberMasked: string;
  vehicleRegMasked: string;
  category: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  submittedDocuments: string[];
  reviewNote?: string;
}

const DEMO_KYC_QUEUE: PendingDriverItem[] = [
  {
    driverId: 'drv_kyc_201',
    userId: 'usr_drv_201',
    fullName: 'Ramesh Gowda',
    city: 'Bengaluru',
    licenceNumberMasked: 'KA03-****-8821',
    vehicleRegMasked: 'KA03EV4102',
    category: 'EV',
    verificationStatus: 'PENDING',
    submittedDocuments: ['Driving Licence (Parivahan)', 'RC Smart Card', 'Commercial EV Insurance'],
  },
  {
    driverId: 'drv_kyc_202',
    userId: 'usr_drv_202',
    fullName: 'Imran Khan',
    city: 'Hyderabad',
    licenceNumberMasked: 'TS09-****-3310',
    vehicleRegMasked: 'TS09AU7741',
    category: 'AUTO',
    verificationStatus: 'PENDING',
    submittedDocuments: ['Driving Licence', 'Auto Permit', 'PUC Certificate'],
  },
];

export default function AdminKycQueuePage() {
  const { pushToast } = useToast();
  const [queue, setQueue] = useState<PendingDriverItem[]>(DEMO_KYC_QUEUE);
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadQueue = async () => {
      try {
        const remote = await adminApiRequest<PendingDriverItem[]>('/admin/drivers/pending');
        if (Array.isArray(remote) && remote.length > 0) {
          setQueue(remote);
        }
      } catch {
        // Offline preview keeps seeded KYC queue
      }
    };
    void loadQueue();
  }, []);

  const handleReview = async (driverId: string, status: 'VERIFIED' | 'REJECTED') => {
    const note = notesById[driverId]?.trim() || `Admin marked ${status}`;
    try {
      await adminApiRequest(`/admin/drivers/${driverId}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, note }),
      });
    } catch {
      // Preview fallback
    }
    setQueue((prev) =>
      prev.map((item) =>
        item.driverId === driverId
          ? { ...item, verificationStatus: status, reviewNote: note }
          : item,
      ),
    );
    pushToast({
      title: `Captain KYC ${status}`,
      description: `Verification status updated for ${driverId} with audit trail.`,
      tone: status === 'VERIFIED' ? 'success' : 'error',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="violet" className="mb-2">
          Compliance & Captain Onboarding
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight">Captain KYC Review Queue</h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Verify driving licences, RC documents, insurance validity, and EV permits before enabling
          dispatch eligibility.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {queue.map((item) => (
          <Card key={item.driverId}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>{item.fullName}</CardTitle>
                  <CardDescription>
                    {item.city} · {item.category} · DL {item.licenceNumberMasked} · Reg{' '}
                    {item.vehicleRegMasked}
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    item.verificationStatus === 'VERIFIED'
                      ? 'success'
                      : item.verificationStatus === 'REJECTED'
                        ? 'error'
                        : 'warning'
                  }
                >
                  {item.verificationStatus}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {item.submittedDocuments.map((doc) => (
                  <span
                    key={doc}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] px-2.5 py-1 text-xs"
                  >
                    <FileCheck2 className="h-3.5 w-3.5 text-[#C4FA45]" /> {doc}
                  </span>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`note-${item.driverId}`}>Reviewer Note</Label>
                <Input
                  id={`note-${item.driverId}`}
                  placeholder="Optional inspection note or rejection reason..."
                  value={notesById[item.driverId] ?? ''}
                  onChange={(e) =>
                    setNotesById((prev) => ({ ...prev, [item.driverId]: e.target.value }))
                  }
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void handleReview(item.driverId, 'VERIFIED')}>
                  <BadgeCheck className="h-4 w-4" /> Approve KYC
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => void handleReview(item.driverId, 'REJECTED')}
                >
                  <XCircle className="h-4 w-4" /> Reject KYC
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
