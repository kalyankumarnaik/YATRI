import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/cn.js';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yatri-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--yatri-bg)] disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-[#C4FA45] text-[#10151E] hover:bg-[#b5eb35] shadow-sm shadow-[#C4FA45]/20',
        secondary: 'bg-[#7965F5] text-white hover:bg-[#6a55e6] shadow-sm shadow-[#7965F5]/20',
        outline:
          'border border-[var(--yatri-border)] bg-transparent text-[var(--yatri-fg)] hover:border-[var(--yatri-primary)] hover:bg-[var(--yatri-surface-elevated)]',
        ghost: 'bg-transparent text-[var(--yatri-fg)] hover:bg-[var(--yatri-surface-elevated)]',
        danger: 'bg-[#EF4444] text-white hover:bg-[#dc2626]',
      },
      size: {
        sm: 'h-9 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  isLoading = false,
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
