import type { InputHTMLAttributes, LabelHTMLAttributes, SelectHTMLAttributes } from 'react';
import { cn } from '../lib/cn.js';

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={cn('text-sm font-medium text-[var(--yatri-fg)]', className)} {...props} />
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export function Input({ className, error, id, ...props }: InputProps) {
  const errorId = id && error ? `${id}-error` : undefined;
  return (
    <div className="w-full space-y-1">
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={cn(
          'flex h-10 w-full rounded-xl border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] px-3 py-2 text-sm text-[var(--yatri-fg)] placeholder:text-[var(--yatri-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yatri-primary)] disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-[#EF4444] focus-visible:ring-[#EF4444]',
          className,
        )}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[#EF4444]">
          {error}
        </p>
      )}
    </div>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export function Select({ className, error, id, children, ...props }: SelectProps) {
  const errorId = id && error ? `${id}-error` : undefined;
  return (
    <div className="w-full space-y-1">
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={cn(
          'flex h-10 w-full rounded-xl border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] px-3 py-2 text-sm text-[var(--yatri-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yatri-primary)] disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-[#EF4444]',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[#EF4444]">
          {error}
        </p>
      )}
    </div>
  );
}
