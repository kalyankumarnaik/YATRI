import { AlertTriangle, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/cn.js';
import { Button } from './Button.js';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-xl bg-[var(--yatri-surface-elevated)]', className)}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--yatri-border)] bg-[var(--yatri-surface)] p-8 text-center">
      <div className="mb-3 rounded-full bg-[var(--yatri-surface-elevated)] p-3 text-[var(--yatri-muted)]">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h4 className="font-display text-base font-semibold">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-[var(--yatri-muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-6 text-center"
    >
      <AlertTriangle className="mb-2 h-6 w-6 text-[#EF4444]" />
      <h4 className="font-display text-base font-semibold text-[#EF4444]">{title}</h4>
      <p className="mt-1 max-w-md text-sm text-[var(--yatri-fg)]">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
