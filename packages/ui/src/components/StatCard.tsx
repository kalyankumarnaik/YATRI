import type { ReactNode } from 'react';
import { Card, CardContent } from './Card.js';
import { Badge } from './Badge.js';
import { cn } from '../lib/cn.js';

export interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  delta?: string;
  deltaTone?: 'success' | 'warning' | 'error' | 'lime' | 'violet';
  icon?: ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  hint,
  delta,
  deltaTone = 'lime',
  icon,
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        'transition-transform duration-200 hover:-translate-y-0.5 hover:border-[var(--yatri-primary)]/50',
        className,
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide uppercase text-[var(--yatri-muted)]">
              {label}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold tracking-tight">{value}</p>
          </div>
          {icon && (
            <div className="rounded-xl bg-[var(--yatri-surface-elevated)] p-2.5 text-[#C4FA45]">
              {icon}
            </div>
          )}
        </div>
        {(delta || hint) && (
          <div className="mt-3 flex items-center gap-2 text-xs text-[var(--yatri-muted)]">
            {delta && <Badge variant={deltaTone}>{delta}</Badge>}
            {hint && <span>{hint}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
