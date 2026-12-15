import type { ReactNode } from 'react';
import { cn } from '../lib/cn.js';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  badge?: string | number;
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: readonly TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex flex-wrap gap-1 rounded-xl border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] p-1',
        className,
      )}
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yatri-primary)]',
              selected
                ? 'bg-[#C4FA45] text-[#10151E]'
                : 'text-[var(--yatri-muted)] hover:text-[var(--yatri-fg)]',
            )}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span className="rounded-full bg-black/15 px-1.5 text-[11px]">{tab.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ active, children }: { active: boolean; children: ReactNode }) {
  if (!active) return null;
  return <div role="tabpanel">{children}</div>;
}
