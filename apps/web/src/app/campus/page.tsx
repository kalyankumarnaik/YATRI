import Link from 'next/link';
import { CalendarClock, GraduationCap, MapPinned, Users } from 'lucide-react';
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

const SAMPLE_CAMPUSES = [
  {
    name: 'IIIT / Tech Campus Hub — Bengaluru',
    city: 'Bengaluru',
    pickupHubs: ['Main Academic Gate', 'Hostel Block C Bay', 'Library Transit Plaza'],
    passDiscount: '25% semester pass discount',
  },
  {
    name: 'HITEC University Corridor — Hyderabad',
    city: 'Hyderabad',
    pickupHubs: ['North Gate Bus Bay', 'Engineering Quad', 'Metro Feeder Gate'],
    passDiscount: '20% student pool discount',
  },
  {
    name: 'Shivajinagar College Cluster — Pune',
    city: 'Pune',
    pickupHubs: ['FC Road Hub', 'Hostel Annex', 'Central Auditorium'],
    passDiscount: '25% semester pass discount',
  },
] as const;

export default function CampusPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-12 sm:px-6"
      >
        <div className="max-w-3xl space-y-3">
          <Badge variant="violet">
            <GraduationCap className="h-3.5 w-3.5" /> YATRI Campus
          </Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight">
            Built for Campus Commutes &amp; Student Groups
          </h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Configurable college records, institutional verification, designated hostel/academic
            pickup hubs, group rides, and semester ride passes.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <Card>
            <CardHeader>
              <GraduationCap className="h-6 w-6 text-[#C4FA45]" />
              <CardTitle className="pt-2 text-lg">Student Verification</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Verify college email &amp; student ID inside your Passenger dashboard to unlock
                campus corridors and student pricing rules.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Users className="h-6 w-6 text-[#7965F5]" />
              <CardTitle className="pt-2 text-lg">Group &amp; Event Rides</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Share rides with classmates along compatible campus routes or schedule rides for
                fests, exams, and station transfers.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CalendarClock className="h-6 w-6 text-[#22C55E]" />
              <CardTitle className="pt-2 text-lg">Recurring Class Schedules</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Automate weekday morning pickups with YATRI Commute and skip college holidays in one
                click.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {SAMPLE_CAMPUSES.map((campus) => (
            <Card key={campus.name} glass>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="lime">{campus.city}</Badge>
                  <MapPinned className="h-4 w-4 text-[#7965F5]" />
                </div>
                <CardTitle className="pt-2 text-base">{campus.name}</CardTitle>
                <CardDescription>{campus.passDiscount}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-xs text-[var(--yatri-muted)]">
                  {campus.pickupHubs.map((hub) => (
                    <li key={hub}>&bull; {hub}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-3">
          <Link href="/dashboard/campus">
            <Button variant="secondary">Open Campus Dashboard</Button>
          </Link>
          <Link href="/register">
            <Button variant="outline">Create Student Account</Button>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
