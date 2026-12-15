import type { ReactNode } from 'react';
import { YatriLogo } from './YatriLogo.js';
import { ThemeToggle } from './ThemeToggle.js';
import { Badge } from './Badge.js';
import { cn } from '../lib/cn.js';

export interface NavItem {
  href: string;
  label: string;
  icon?: ReactNode;
  active?: boolean;
}

export interface RoleShellProps {
  roleLabel: string;
  navItems: readonly NavItem[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  headerRight?: ReactNode;
  renderLink?: (item: NavItem, children: ReactNode, className: string) => ReactNode;
  children: ReactNode;
}

export function RoleShell({
  roleLabel,
  navItems,
  theme,
  onToggleTheme,
  headerRight,
  renderLink,
  children,
}: RoleShellProps) {
  const defaultLink = (item: NavItem, content: ReactNode, className: string) => (
    <a
      key={item.href}
      href={item.href}
      className={className}
      aria-current={item.active ? 'page' : undefined}
    >
      {content}
    </a>
  );
  const linkFn = renderLink ?? defaultLink;

  return (
    <div className="min-h-screen bg-[var(--yatri-bg)] text-[var(--yatri-fg)]">
      <a
        href="#yatri-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#C4FA45] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#10151E]"
      >
        Skip to content
      </a>

      <div className="flex">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--yatri-border)] bg-[var(--yatri-surface)] lg:flex">
          <div className="flex items-center justify-between border-b border-[var(--yatri-border)] px-5 py-4">
            <YatriLogo size={32} />
            <Badge variant="violet">{roleLabel}</Badge>
          </div>
          <nav aria-label={`${roleLabel} navigation`} className="flex-1 space-y-1 p-3">
            {navItems.map((item) =>
              linkFn(
                item,
                <>
                  {item.icon}
                  <span>{item.label}</span>
                </>,
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  item.active
                    ? 'bg-[#C4FA45] text-[#10151E]'
                    : 'text-[var(--yatri-muted)] hover:bg-[var(--yatri-surface-elevated)] hover:text-[var(--yatri-fg)]',
                ),
              ),
            )}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--yatri-border)] bg-[var(--yatri-glass-bg)] px-4 py-3 backdrop-blur-md sm:px-6">
            <div className="flex items-center gap-3 lg:hidden">
              <YatriLogo size={28} />
              <Badge variant="violet">{roleLabel}</Badge>
            </div>
            <div className="hidden text-sm text-[var(--yatri-muted)] lg:block">
              YATRI Mobility Operations
            </div>
            <div className="flex items-center gap-3">
              {headerRight}
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
          </header>

          <main id="yatri-main-content" className="flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-[var(--yatri-border)] bg-[var(--yatri-surface)] px-2 py-2 lg:hidden"
      >
        {navItems.slice(0, 5).map((item) =>
          linkFn(
            item,
            <>
              {item.icon}
              <span className="truncate text-[10px] font-medium">{item.label}</span>
            </>,
            cn(
              'flex min-w-0 flex-col items-center gap-1 rounded-lg px-2 py-1',
              item.active ? 'text-[#C4FA45]' : 'text-[var(--yatri-muted)]',
            ),
          ),
        )}
      </nav>
    </div>
  );
}
