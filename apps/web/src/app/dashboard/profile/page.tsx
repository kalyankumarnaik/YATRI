'use client';

import { useState, type FormEvent } from 'react';
import { Download, MapPin, Plus, ShieldAlert, Trash2, UserCheck } from 'lucide-react';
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
  Select,
  useToast,
} from '@yatri/ui';
import { useAuthStore } from '@/store/auth-store';

interface ContactRow {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

interface AddressRow {
  id: string;
  label: 'HOME' | 'WORK' | 'FAVOURITE';
  title: string;
  address: string;
}

export default function PassengerProfilePage() {
  const { user, clearSession } = useAuthStore();
  const { pushToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName ?? 'Aarav Passenger');
  const [lang, setLang] = useState('en');
  const [preferEv, setPreferEv] = useState(true);
  const [nightGuard, setNightGuard] = useState(true);
  const [pushOptIn, setPushOptIn] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);

  const [contacts, setContacts] = useState<ContactRow[]>([
    { id: 'ec-1', name: 'Ananya Sharma', phone: '+919876543210', relation: 'Sister' },
  ]);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRel, setContactRel] = useState('Family');

  const [addresses, setAddresses] = useState<AddressRow[]>([
    { id: 'addr-1', label: 'HOME', title: 'Home', address: '12th Main, Indiranagar, Bengaluru' },
    { id: 'addr-2', label: 'WORK', title: 'Office', address: 'Bagmane Tech Park, CV Raman Nagar' },
  ]);
  const [addrLabel, setAddrLabel] = useState<'HOME' | 'WORK' | 'FAVOURITE'>('FAVOURITE');
  const [addrTitle, setAddrTitle] = useState('');
  const [addrText, setAddrText] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    pushToast({ title: 'Profile & privacy preferences saved', tone: 'success' });
  };

  const handleAddContact = (e: FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) return;
    setContacts((prev) => [
      ...prev,
      {
        id: `ec-${Date.now()}`,
        name: contactName.trim(),
        phone: contactPhone.trim(),
        relation: contactRel,
      },
    ]);
    setContactName('');
    setContactPhone('');
    pushToast({ title: 'Trusted emergency contact added', tone: 'success' });
  };

  const handleAddAddress = (e: FormEvent) => {
    e.preventDefault();
    if (!addrTitle.trim() || !addrText.trim()) return;
    setAddresses((prev) => [
      ...prev,
      {
        id: `addr-${Date.now()}`,
        label: addrLabel,
        title: addrTitle.trim(),
        address: addrText.trim(),
      },
    ]);
    setAddrTitle('');
    setAddrText('');
    pushToast({ title: 'Saved address added', tone: 'success' });
  };

  const handleExportData = () => {
    const payload = JSON.stringify(
      {
        exportedAtIso: new Date().toISOString(),
        fullName,
        preferredLang: lang,
        preferences: { preferEv, nightGuard, pushOptIn, marketingConsent },
        emergencyContacts: contacts,
        savedAddresses: addresses,
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yatri-my-data.json';
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Personal data export downloaded', tone: 'info' });
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="violet">Account &amp; DPDP Controls</Badge>
        <h1 className="mt-2 font-display text-3xl font-bold">Profile, Contacts &amp; Privacy</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserCheck className="h-5 w-5 text-[#C4FA45]" /> Personal &amp; Privacy Settings
            </CardTitle>
            <CardDescription>
              Manage identity, language, mobility defaults, and consents.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="prof-name">Full Name</Label>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prof-lang">Preferred Language</Label>
                <Select id="prof-lang" value={lang} onChange={(e) => setLang(e.target.value)}>
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="kn">Kannada (ಕನ್ನಡ)</option>
                  <option value="te">Telugu (తెలుగు)</option>
                  <option value="ta">Tamil (தமிழ்)</option>
                </Select>
              </div>
              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3">
                  <span>Prefer EV options in SmartMatch</span>
                  <input
                    type="checkbox"
                    checked={preferEv}
                    onChange={(e) => setPreferEv(e.target.checked)}
                    className="accent-[#C4FA45]"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3">
                  <span>Enable NightGuard check-ins (22:00–05:00)</span>
                  <input
                    type="checkbox"
                    checked={nightGuard}
                    onChange={(e) => setNightGuard(e.target.checked)}
                    className="accent-[#C4FA45]"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3">
                  <span>Ride status push notifications</span>
                  <input
                    type="checkbox"
                    checked={pushOptIn}
                    onChange={(e) => setPushOptIn(e.target.checked)}
                    className="accent-[#C4FA45]"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3">
                  <span>Promotional offers consent</span>
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="accent-[#C4FA45]"
                  />
                </label>
              </div>
              <Button type="submit">Save Preferences</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldAlert className="h-5 w-5 text-[#EF4444]" /> Trusted Emergency Contacts
              </CardTitle>
              <CardDescription>
                Notified on YATRI Shield SOS or NightGuard escalations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">
                        {c.name} ({c.relation})
                      </p>
                      <p className="text-[var(--yatri-muted)]">{c.phone}</p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${c.name}`}
                      onClick={() => setContacts((prev) => prev.filter((item) => item.id !== c.id))}
                    >
                      <Trash2 className="h-4 w-4 text-[#EF4444]" />
                    </Button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddContact} className="grid gap-2 sm:grid-cols-3">
                <Input
                  placeholder="Name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
                <Input
                  placeholder="+91..."
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
                <div className="flex gap-2">
                  <Input
                    placeholder="Relation"
                    value={contactRel}
                    onChange={(e) => setContactRel(e.target.value)}
                  />
                  <Button type="submit" size="icon" aria-label="Add contact">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-[#7965F5]" /> Saved Addresses
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3 text-xs"
                >
                  <div>
                    <Badge variant="default">{a.label}</Badge>
                    <p className="mt-1 font-semibold">{a.title}</p>
                    <p className="text-[var(--yatri-muted)]">{a.address}</p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove ${a.title}`}
                    onClick={() => setAddresses((prev) => prev.filter((item) => item.id !== a.id))}
                  >
                    <Trash2 className="h-4 w-4 text-[#EF4444]" />
                  </Button>
                </div>
              ))}
              <form onSubmit={handleAddAddress} className="grid gap-2 sm:grid-cols-3">
                <Select
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value as AddressRow['label'])}
                >
                  <option value="HOME">Home</option>
                  <option value="WORK">Work</option>
                  <option value="FAVOURITE">Favourite</option>
                </Select>
                <Input
                  placeholder="Title"
                  value={addrTitle}
                  onChange={(e) => setAddrTitle(e.target.value)}
                />
                <div className="flex gap-2">
                  <Input
                    placeholder="Address"
                    value={addrText}
                    onChange={(e) => setAddrText(e.target.value)}
                  />
                  <Button type="submit" size="icon" aria-label="Add address">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="font-display text-base font-semibold">
              Data Portability &amp; Account Deletion
            </p>
            <p className="text-xs text-[var(--yatri-muted)]">
              Download your account JSON or deactivate your YATRI account (sessions revoked
              immediately).
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleExportData}>
              <Download className="h-4 w-4" /> Export My Data
            </Button>
            <Button variant="danger" onClick={() => setDeleteDialogOpen(true)}>
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete YATRI Account?"
        description="This revokes all active sessions and schedules PII anonymization while retaining immutable statutory invoice records."
        confirmLabel="Confirm Deletion"
        variant="danger"
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => {
          setDeleteDialogOpen(false);
          clearSession();
          pushToast({ title: 'Account deletion scheduled and sessions revoked', tone: 'info' });
        }}
      />
    </div>
  );
}
