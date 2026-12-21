'use client';

import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
  /** dark = sitting on a dark emerald surface; light = on a light surface */
  tone?: 'light' | 'dark';
}

/**
 * HireHunt logo — concept 1: two pillars forming an H, mint target at the
 * crossbar. Hand-coded SVG, flat Midnight Emerald, no gradients.
 * Geometry is on a 32 grid with 4.5-wide pillars so it stays crisp at
 * 16px (favicon) and 32px (header).
 */
export function Logo({ size = 'md', className, showText = false, tone = 'dark' }: LogoProps) {
  const markSizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-10 h-10',
    xl: 'w-12 h-12',
  };

  const textSizeClasses = {
    sm: 'text-[15px]',
    md: 'text-[17px]',
    lg: 'text-[19px]',
    xl: 'text-2xl',
  };

  const onDark = tone === 'dark';
  // Tile + pillar colours flip so the mark keeps contrast on both surfaces.
  const tile = onDark ? '#0E3B2E' : '#174D38';
  const pillar = onDark ? '#D6F7E8' : '#FFFFFF';
  const target = '#5EBE97';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        viewBox="0 0 32 32"
        className={cn('shrink-0 select-none', markSizeClasses[size])}
        aria-hidden="true"
        focusable="false"
      >
        <rect width="32" height="32" rx="8" fill={tile} />
        {/* Pillars */}
        <rect x="7" y="6" width="4.5" height="20" rx="1.2" fill={pillar} />
        <rect x="20.5" y="6" width="4.5" height="20" rx="1.2" fill={pillar} />
        {/* Crossbar */}
        <rect x="11.5" y="14.2" width="9" height="3.6" fill={target} />
        {/* Target */}
        <circle cx="16" cy="16" r="3.4" fill={target} stroke={tile} strokeWidth="1.4" />
        <circle cx="16" cy="16" r="1.3" fill={tile} />
      </svg>

      {showText && (
        <span
          className={cn(
            'font-display font-bold tracking-tight leading-none',
            textSizeClasses[size]
          )}
        >
          <span className={onDark ? 'text-white' : 'text-[var(--color-emerald-deep)]'}>Hire</span>
          <span className={onDark ? 'text-[var(--color-emerald-mint)]' : 'text-[var(--color-emerald-mid)]'}>
            Hunt
          </span>
        </span>
      )}
    </span>
  );
}

export function LogoMark({
  size = 'md',
  className,
  tone = 'dark',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  tone?: 'light' | 'dark';
}) {
  return <Logo size={size} className={className} showText={false} tone={tone} />;
}
