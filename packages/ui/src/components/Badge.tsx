import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn.js';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--yatri-surface-elevated)] text-[var(--yatri-fg)] border border-[var(--yatri-border)]',
        lime: 'bg-[#C4FA45]/15 text-[#C4FA45] border border-[#C4FA45]/30',
        violet: 'bg-[#7965F5]/15 text-[#7965F5] border border-[#7965F5]/30',
        success: 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30',
        warning: 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30',
        error: 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
