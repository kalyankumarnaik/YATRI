import type { Metadata } from 'next';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import type { ReactNode } from 'react';
import { FleetProviders } from '@/components/FleetProviders';
import { FleetShell } from '@/components/FleetShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'YATRI Fleet — Partner Operations & Utilization',
  description:
    'Organization-isolated vehicle inventory, maintenance, EV charging, and driver analytics.',
};

export default function FleetRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <FleetProviders>
          <FleetShell>{children}</FleetShell>
        </FleetProviders>
      </body>
    </html>
  );
}
