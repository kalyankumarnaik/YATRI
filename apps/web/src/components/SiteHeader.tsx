'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { Button, ThemeToggle, YatriLogo } from '@yatri/ui';
import { useYatriTheme } from './ThemeProvider';

const PUBLIC_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/book', label: 'Book a Ride' },
  { href: '/services', label: 'Services' },
  { href: '/safety', label: 'Safety' },
  { href: '/become-a-captain', label: 'Become a Captain' },
  { href: '/campus', label: 'YATRI Campus' },
  { href: '/plus', label: 'YATRI Plus' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
] as const;

export function SiteHeader() {
  const { theme, toggleTheme } = useYatriTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--yatri-border)] bg-[var(--yatri-glass-bg)] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="YATRI Home">
          <YatriLogo size={34} showWordmark />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-5 xl:flex">
          {PUBLIC_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--yatri-muted)] transition-colors hover:text-[var(--yatri-fg)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          <Link href="/login" className="hidden sm:inline-flex">
            <Button variant="ghost" size="sm">
              Login
            </Button>
          </Link>
          <Link href="/register" className="hidden sm:inline-flex">
            <Button variant="primary" size="sm">
              Register
            </Button>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--yatri-border)] xl:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-4 py-4 xl:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {PUBLIC_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--yatri-fg)] hover:bg-[var(--yatri-surface-elevated)]"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full">
                Login
              </Button>
            </Link>
            <Link href="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
              <Button variant="primary" className="w-full">
                Register
              </Button>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
