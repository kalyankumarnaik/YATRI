import type { Metadata } from 'next';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import type { ReactNode } from 'react';
import { AdminProviders } from '@/components/AdminProviders';
import { AdminShell } from '@/components/AdminShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'YATRI Admin — Enterprise Mobility Control Plane',
  description:
    'Platform KPIs, Driver KYC governance, Pricing & Zone controls, Feature Flags, Finance & Audit portal.',
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <AdminProviders>
          <AdminShell>{children}</AdminShell>
        </AdminProviders>
      </body>
    </html>
  );
}
