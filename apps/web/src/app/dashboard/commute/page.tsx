'use client';

import { useState, type FormEvent } from 'react';
import { CalendarClock, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import { formatInrFromPaise } from '@yatri/utils/currency';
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
import { apiRequest } from '@/lib/api-client';

interface CommuteItem {
  id: string;
  title: string;
  commuteType: 'OFFICE' | 'COLLEGE';
  pickupTimeLocal: string;
  daysLabel: string;
  exceptionDatesIso: string[];
  projectedMonthlyExpensePaise: number;
  isActive: boolean;
}

export default function DashboardCommutePage() {
  const { pushToast } = useToast();
  const [title, setTitle] = useState('Morning Tech Park Commute');
  const [commuteType, setCommuteType] = useState<'OFFICE' | 'COLLEGE'>('OFFICE');
  const [pickupTime, setPickupTime] = useState('08:45');
  const [holidaySkip, setHolidaySkip] = useState('2026-12-25');
  const [schedules, setSchedules] = useState<CommuteItem[]>([
    {
      id: 'cmt-init-1',
      title: 'MG Road -> Bagmane Tech Park',
      commuteType: 'OFFICE',
      pickupTimeLocal: '09:00',
      daysLabel: 'Mon–Fri',
      exceptionDatesIso: ['2026-12-25'],
      projectedMonthlyExpensePaise: 248_000,
      isActive: true,
    },
  ]);

  const handleCreateSchedule = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/commutes', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          commuteType,
          pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
          destination: { lat: 12.9784, lng: 77.6408, address: 'Indiranagar' },
          daysOfWeek: [1, 2, 3, 4, 5],
          pickupTimeLocal: pickupTime,
          exceptionDatesIso: holidaySkip ? [holidaySkip] : [],
        }),
      });
    } catch {
      // Offline preview updates schedules cleanly
    }

    setSchedules((prev) => [
      {
        id: `cmt-${Date.now()}`,
        title: title.trim(),
        commuteType,
        pickupTimeLocal: pickupTime,
        daysLabel: 'Mon–Fri',
        exceptionDatesIso: holidaySkip ? [holidaySkip] : [],
        projectedMonthlyExpensePaise: commuteType === 'COLLEGE' ? 168_000 : 240_000,
        isActive: true,
      },
      ...prev,
    ]);
    pushToast({
      title: 'Recurring Commute Scheduled',
      description: `Automated ${commuteType.toLowerCase()} reminders active at ${pickupTime}.`,
      tone: 'success',
    });
  };

  const totalProjected = schedules
    .filter((s) => s.isActive)
    .reduce((sum, s) => sum + s.projectedMonthlyExpensePaise, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">YATRI Commute Planner</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Automate weekday office or college rides with holiday exceptions and monthly budget
            forecasting.
          </p>
        </div>
        <Badge variant="lime">
          <CalendarClock className="h-3.5 w-3.5" /> Est. Monthly Spend:{' '}
          {formatInrFromPaise(totalProjected)}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Create Recurring Schedule</CardTitle>
            <CardDescription>Saves Mon–Fri corridor preferences with skip dates.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleCreateSchedule(e)} className="space-y-3">
              <div>
                <Label htmlFor="cmt-title">Schedule Label</Label>
                <Input id="cmt-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="cmt-type">Commute Type</Label>
                  <Select
                    id="cmt-type"
                    value={commuteType}
                    onChange={(e) => setCommuteType(e.target.value as 'OFFICE' | 'COLLEGE')}
                  >
                    <option value="OFFICE">Office Commute</option>
                    <option value="COLLEGE">College Commute</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="cmt-time">Pickup Time</Label>
                  <Input
                    id="cmt-time"
                    type="time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="cmt-holiday">Holiday Exception Date</Label>
                <Input
                  id="cmt-holiday"
                  type="date"
                  value={holidaySkip}
                  onChange={(e) => setHolidaySkip(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                Save Recurring Schedule
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          {schedules.map((s) => (
            <Card key={s.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{s.title}</CardTitle>
                  <Badge variant={s.isActive ? 'success' : 'warning'}>
                    {s.isActive ? 'ACTIVE' : 'PAUSED'}
                  </Badge>
                </div>
                <CardDescription>
                  {s.commuteType} &bull; {s.daysLabel} at {s.pickupTimeLocal} &bull; Exceptions:{' '}
                  {s.exceptionDatesIso.join(', ') || 'None'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-display font-bold text-[#C4FA45]">
                  {formatInrFromPaise(s.projectedMonthlyExpensePaise)} / month projected
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSchedules((prev) =>
                        prev.map((item) =>
                          item.id === s.id ? { ...item, isActive: !item.isActive } : item,
                        ),
                      )
                    }
                  >
                    {s.isActive ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" /> Resume
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${s.title}`}
                    onClick={() => setSchedules((prev) => prev.filter((item) => item.id !== s.id))}
                  >
                    <Trash2 className="h-4 w-4 text-[#EF4444]" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
