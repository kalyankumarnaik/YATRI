'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bot,
  CalendarClock,
  Car,
  Compass,
  GraduationCap,
  History,
  LayoutDashboard,
  Leaf,
  LogOut,
  Package,
  ShieldAlert,
  Sparkles,
  Trophy,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { Button, RoleShell, type NavItem } from '@yatri/ui';
import { useYatriTheme } from '@/components/ThemeProvider';
import { useAuthStore } from '@/store/auth-store';

export function PassengerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useYatriTheme();
  const { user, hydrated, hydrate, clearSession } = useAuthStore();

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  const navItems: NavItem[] = [
    {
      href: '/dashboard',
      label: 'Overview',
      icon: <LayoutDashboard className="h-4 w-4" />,
      active: pathname === '/dashboard',
    },
    {
      href: '/dashboard/book',
      label: 'Book Ride',
      icon: <Compass className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/book'),
    },
    {
      href: '/dashboard/rides',
      label: 'My Rides',
      icon: <History className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/rides'),
    },
    {
      href: '/dashboard/pool',
      label: 'YATRI Pool',
      icon: <Users className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/pool'),
    },
    {
      href: '/dashboard/express',
      label: 'Express Parcel',
      icon: <Package className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/express'),
    },
    {
      href: '/dashboard/commute',
      label: 'Commute',
      icon: <CalendarClock className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/commute'),
    },
    {
      href: '/dashboard/campus',
      label: 'Campus',
      icon: <GraduationCap className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/campus'),
    },
    {
      href: '/dashboard/safety',
      label: 'Shield & NightGuard',
      icon: <ShieldAlert className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/safety'),
    },
    {
      href: '/dashboard/green',
      label: 'YATRI Green',
      icon: <Leaf className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/green'),
    },
    {
      href: '/dashboard/wallet',
      label: 'Wallet & Pay',
      icon: <Wallet className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/wallet'),
    },
    {
      href: '/dashboard/plus',
      label: 'YATRI Plus',
      icon: <Sparkles className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/plus'),
    },
    {
      href: '/dashboard/rewards',
      label: 'Rewards',
      icon: <Trophy className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/rewards'),
    },
    {
      href: '/dashboard/assistant',
      label: 'AI Assistant',
      icon: <Bot className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/assistant'),
    },
    {
      href: '/dashboard/profile',
      label: 'Profile & Privacy',
      icon: <User className="h-4 w-4" />,
      active: pathname.startsWith('/dashboard/profile'),
    },
  ];

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  return (
    <RoleShell
      roleLabel="Passenger"
      navItems={navItems}
      theme={theme}
      onToggleTheme={toggleTheme}
      renderLink={(item, content, className) => (
        <Link
          key={item.href}
          href={item.href}
          className={className}
          aria-current={item.active ? 'page' : undefined}
        >
          {content}
        </Link>
      )}
      headerRight={
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-[var(--yatri-muted)] sm:inline">
            {user ? user.fullName : 'Guest Preview'}
          </span>
          <Link href="/dashboard/book">
            <Button size="sm">
              <Car className="h-3.5 w-3.5" /> Quick Book
            </Button>
          </Link>
          {user ? (
            <Button size="sm" variant="ghost" onClick={handleLogout} aria-label="Logout">
              <LogOut className="h-4 w-4" />
            </Button>
          ) : (
            <Link href="/login">
              <Button size="sm" variant="outline">
                Login
              </Button>
            </Link>
          )}
        </div>
      }
    >
      {children}
    </RoleShell>
  );
}
