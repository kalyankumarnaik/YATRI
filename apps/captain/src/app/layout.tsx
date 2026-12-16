import type { Metadata } from 'next';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import type { ReactNode } from 'react';
import { CaptainProviders } from '@/components/CaptainProviders';
import { CaptainShell } from '@/components/CaptainShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'YATRI Captain — Driver Operations Portal',
  description: 'Manage live ride dispatch, OTP initiation, earnings, EV charging hubs, and KYC.',
};

export default function CaptainRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <CaptainProviders>
          <CaptainShell>{children}</CaptainShell>
        </CaptainProviders>
      </body>
    </html>
  );
}
