import { Moon, Sun } from 'lucide-react';
import { cn } from '../lib/cn.js';

export interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onToggle: () => void;
  className?: string;
}

export function ThemeToggle({ theme, onToggle, className }: ThemeToggleProps) {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--yatri-border)] bg-[var(--yatri-surface)] text-[var(--yatri-fg)] transition-colors hover:border-[var(--yatri-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yatri-primary)]',
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[#C4FA45]" />
      ) : (
        <Moon className="h-4 w-4 text-[#7965F5]" />
      )}
    </button>
  );
}
