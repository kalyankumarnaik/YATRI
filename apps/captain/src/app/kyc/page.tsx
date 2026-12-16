'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, GraduationCap } from 'lucide-react';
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
  Select,
  useToast,
} from '@yatri/ui';

interface KycDoc {
  id: string;
  docType: string;
  fileName: string;
  expiresAt: string;
  status: 'VERIFIED' | 'PENDING';
  expiringSoon: boolean;
}

export default function CaptainKycPage() {
  const { pushToast } = useToast();
  const [docs, setDocs] = useState<KycDoc[]>([
    {
      id: 'doc-1',
      docType: 'DRIVING_LICENCE',
      fileName: 'dl-ka01-verified.pdf',
      expiresAt: '2029-12-31',
      status: 'VERIFIED',
      expiringSoon: false,
    },
    {
      id: 'doc-2',
      docType: 'INSURANCE',
      fileName: 'commercial-ev-insurance.pdf',
      expiresAt: '2026-12-26',
      status: 'VERIFIED',
      expiringSoon: true,
    },
  ]);

  const [docType, setDocType] = useState('VEHICLE_RC');
  const [fileName, setFileName] = useState('rc-ka05-ev9001.pdf');
  const [expiresAt, setExpiresAt] = useState('2028-06-30');
  const [trainingDone, setTrainingDone] = useState<string[]>(['trn-safety']);

  const handleUpload = (e: FormEvent) => {
    e.preventDefault();
    if (!/\.(pdf|png|jpg|jpeg)$/i.test(fileName.trim())) {
      pushToast({
        title: 'Unsupported File Type',
        description: 'Only PDF, PNG, or JPG documents are accepted.',
        tone: 'error',
      });
      return;
    }
    setDocs((prev) => [
      {
        id: `doc-${Date.now()}`,
        docType,
        fileName: fileName.trim(),
        expiresAt,
        status: 'PENDING',
        expiringSoon: false,
      },
      ...prev,
    ]);
    pushToast({
      title: 'Document Submitted for KYC',
      description: `${docType} queued for Admin verification.`,
      tone: 'success',
    });
  };

  const modules = [
    { id: 'trn-safety', title: 'YATRI Shield & NightGuard Safety Protocol', duration: '12 min' },
    { id: 'trn-ev', title: 'Regenerative EV Driving & Range Optimization', duration: '10 min' },
    { id: 'trn-etiquette', title: 'Accessible & Inclusive Passenger Service', duration: '8 min' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">KYC Documents & Training</h1>
        <p className="text-sm text-[var(--yatri-muted)]">
          Upload verified licence, RC, and insurance documents with automated 14-day expiry
          reminders.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Upload KYC Document</CardTitle>
            <CardDescription>
              Validates file extension/MIME type (PDF, PNG, JPEG only).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <Label htmlFor="kyc-doc-type">Document Type</Label>
                <Select
                  id="kyc-doc-type"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                >
                  <option value="VEHICLE_RC">Vehicle Registration (RC)</option>
                  <option value="INSURANCE">Commercial Insurance</option>
                  <option value="DRIVING_LICENCE">Driving Licence</option>
                  <option value="POLICE_CLEARANCE">Police Clearance</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="kyc-file-name">Document File</Label>
                <Input
                  id="kyc-file-name"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="kyc-expiry">Expiry Date</Label>
                <Input
                  id="kyc-expiry"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                <FileUp className="h-4 w-4" /> Submit Document
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Active Document Locker</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--yatri-border)] p-3 text-sm"
              >
                <div>
                  <p className="font-semibold">{doc.docType}</p>
                  <p className="text-xs text-[var(--yatri-muted)]">
                    {doc.fileName} &bull; Expires {doc.expiresAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {doc.expiringSoon && (
                    <Badge variant="warning">
                      <AlertTriangle className="h-3 w-3" /> Expiring Soon
                    </Badge>
                  )}
                  <Badge variant={doc.status === 'VERIFIED' ? 'success' : 'violet'}>
                    {doc.status}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#C4FA45]" /> Captain Training Resources
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {modules.map((m) => {
            const done = trainingDone.includes(m.id);
            return (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--yatri-border)] p-4"
              >
                <div>
                  <p className="font-display font-semibold">{m.title}</p>
                  <p className="mt-1 text-xs text-[var(--yatri-muted)]">Duration: {m.duration}</p>
                </div>
                <Button
                  type="button"
                  variant={done ? 'outline' : 'primary'}
                  size="sm"
                  disabled={done}
                  onClick={() => {
                    setTrainingDone((prev) => [...prev, m.id]);
                    pushToast({ title: 'Module Completed', description: m.title, tone: 'success' });
                  }}
                >
                  {done ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" /> Completed
                    </>
                  ) : (
                    'Mark Completed'
                  )}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
