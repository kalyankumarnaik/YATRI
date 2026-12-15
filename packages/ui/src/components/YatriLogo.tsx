import type { SVGProps } from 'react';
import { YATRI_BRAND } from '@yatri/config';
import { cn } from '../lib/cn.js';

export interface YatriLogoProps extends SVGProps<SVGSVGElement> {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

/**
 * Original YATRI mark: a stylized letter Y formed by converging urban transit lanes,
 * a central navigation chevron, and a forward mobility path.
 */
export function YatriLogo({
  size = 36,
  showWordmark = true,
  showTagline = false,
  className,
  ...svgProps
}: YatriLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="YATRI mobility emblem"
        {...svgProps}
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          fill={YATRI_BRAND.colors.midnightBlack}
          stroke="rgba(196, 250, 69, 0.35)"
          strokeWidth="1.5"
        />
        {/* Left & right converging highway arms of the Y */}
        <path
          d="M12 12L24 25L36 12"
          stroke={YATRI_BRAND.colors.electricLime}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Central vertical road stem */}
        <path
          d="M24 25V38"
          stroke={YATRI_BRAND.colors.violet}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* Dashed center road marking & navigation chevron */}
        <path
          d="M24 28V35"
          stroke={YATRI_BRAND.colors.cloudWhite}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="2 2"
        />
        <path
          d="M20.5 14L24 10.5L27.5 14"
          stroke={YATRI_BRAND.colors.electricLime}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-current">YATRI</span>
          {showTagline && (
            <span className="text-[10px] font-medium tracking-wider uppercase opacity-75">
              {YATRI_BRAND.tagline}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
