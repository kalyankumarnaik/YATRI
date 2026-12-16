import type { ReactNode } from 'react';
import { PassengerShell } from '@/components/PassengerShell';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <PassengerShell>{children}</PassengerShell>;
}
