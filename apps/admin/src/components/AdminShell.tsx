'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BadgeCheck,
  FileText,
  Flag,
  IndianRupee,
  LayoutDashboard,
  ShieldAlert,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { Badge, RoleShell, type NavItem } from '@yatri/ui';
import { useAdminTheme } from './AdminProviders';

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useAdminTheme();

  const navItems: NavItem[] = [
    {
      href: '/',
      label: 'Overview & KPIs',
      icon: <LayoutDashboard className="h-4 w-4" />,
      active: pathname === '/',
    },
    {
      href: '/users',
      label: 'Users & Fleets',
      icon: <Users className="h-4 w-4" />,
      active: pathname.startsWith('/users'),
    },
    {
      href: '/kyc',
      label: 'Captain KYC Queue',
      icon: <BadgeCheck className="h-4 w-4" />,
      active: pathname.startsWith('/kyc'),
    },
    {
      href: '/pricing',
      label: 'Zones & Pricing',
      icon: <SlidersHorizontal className="h-4 w-4" />,
      active: pathname.startsWith('/pricing'),
    },
    {
      href: '/flags',
      label: 'Feature Flags & Promos',
      icon: <Flag className="h-4 w-4" />,
      active: pathname.startsWith('/flags'),
    },
    {
      href: '/finance',
      label: 'Finance & Payouts',
      icon: <IndianRupee className="h-4 w-4" />,
      active: pathname.startsWith('/finance'),
    },
    {
      href: '/incidents',
      label: 'Shield & Fraud',
      icon: <ShieldAlert className="h-4 w-4" />,
      active: pathname.startsWith('/incidents'),
    },
    {
      href: '/audit',
      label: 'Audit Logs',
      icon: <FileText className="h-4 w-4" />,
      active: pathname.startsWith('/audit'),
    },
    {
      href: '/health',
      label: 'System Health',
      icon: <Activity className="h-4 w-4" />,
      active: pathname.startsWith('/health'),
    },
  ];

  return (
    <RoleShell
      roleLabel="Platform Admin"
      navItems={navItems}
      theme={theme}
      onToggleTheme={toggleTheme}
      headerRight={<Badge variant="lime">Enterprise Governance · RBAC Protected</Badge>}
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
