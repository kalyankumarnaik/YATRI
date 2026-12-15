import type { Metadata, Viewport } from 'next';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import type { ReactNode } from 'react';
import { YatriProviders } from '@/components/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'YATRI — Your Journey, Our Priority.',
  description:
    'Smarter, Safer, Greener urban mobility platform with FareLock, SmartMatch, YATRI Shield, Campus, Pool, and Express.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#10151E',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#C4FA45] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#10151E]"
        >
          Skip to main content
        </a>
        <YatriProviders>{children}</YatriProviders>
      </body>
    </html>
  );
}
