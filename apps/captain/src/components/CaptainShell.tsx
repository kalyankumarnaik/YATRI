'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Car, FileCheck2, IndianRupee, ShieldCheck } from 'lucide-react';
import { Badge, RoleShell, type NavItem } from '@yatri/ui';
import { useCaptainTheme } from './CaptainProviders';

export function CaptainShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useCaptainTheme();

  const navItems: NavItem[] = [
    {
      href: '/',
      label: 'Operations',
      icon: <Car className="h-4 w-4" />,
      active: pathname === '/',
    },
    {
      href: '/earnings',
      label: 'Earnings & Payouts',
      icon: <IndianRupee className="h-4 w-4" />,
      active: pathname.startsWith('/earnings'),
    },
    {
      href: '/kyc',
      label: 'KYC & Training',
      icon: <FileCheck2 className="h-4 w-4" />,
      active: pathname.startsWith('/kyc'),
    },
  ];

  return (
    <RoleShell
      roleLabel="Captain Portal"
      navItems={navItems}
      theme={theme}
      onToggleTheme={toggleTheme}
      headerRight={
        <Badge variant="success">
          <ShieldCheck className="h-3 w-3" /> KYC Verified (Preview)
        </Badge>
      }
      renderLink={(item, content, className) => (
        <Link key={item.href} href={item.href} className={className}>
          {content}
        </Link>
      )}
    >
      {children}
    </RoleShell>
  );
}
