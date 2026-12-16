'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, Car, LayoutDashboard, Wrench } from 'lucide-react';
import { Badge, RoleShell, type NavItem } from '@yatri/ui';
import { useFleetTheme } from './FleetProviders';

export function FleetShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useFleetTheme();

  const navItems: NavItem[] = [
    {
      href: '/',
      label: 'Fleet Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
      active: pathname === '/',
    },
    {
      href: '/vehicles',
      label: 'Vehicles & Roster',
      icon: <Car className="h-4 w-4" />,
      active: pathname.startsWith('/vehicles'),
    },
    {
      href: '/maintenance',
      label: 'Maintenance & Fuel',
      icon: <Wrench className="h-4 w-4" />,
      active: pathname.startsWith('/maintenance'),
    },
  ];

  return (
    <RoleShell
      roleLabel="Fleet Manager"
      navItems={navItems}
      theme={theme}
      onToggleTheme={toggleTheme}
      headerRight={
        <Badge variant="violet">
          <Building2 className="h-3 w-3" /> Deccan EV Partners (Org Isolated)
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
