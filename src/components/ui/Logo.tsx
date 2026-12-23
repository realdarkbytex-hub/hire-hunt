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
        viewBox="0 0 64 64"
        className={cn('shrink-0 select-none', markSizeClasses[size])}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="hh-tile" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0B6B4A" />
            <stop offset="0.55" stopColor="#0E3B2E" />
            <stop offset="1" stopColor="#07231B" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="14" fill="url(#hh-tile)" />
        <rect x="15" y="14" width="10" height="36" rx="3" fill="#FFFFFF" />
        <rect x="39" y="14" width="10" height="36" rx="3" fill="#FFFFFF" />
        <polygon points="20,42 44,28 41,35 54,24 38,21 41,27 20,35" fill="#FF5A1F" />
      </svg>

      {showText && (
        <span
          className={cn(
            'font-display font-bold tracking-tight leading-none',
            textSizeClasses[size]
          )}
        >
          <span className="text-[var(--color-ink)]">Hire</span>
          <span className="text-[var(--color-emerald-mid)]">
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
