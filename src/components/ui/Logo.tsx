'use client';

import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
  tone?: 'light' | 'dark';
}

/**
 * HireHunt Brand Mark — clean ink-teal tile with geometric monogram
 */
export function Logo({ size = 'md', className, showText = false, tone = 'dark' }: LogoProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm rounded-[8px]',
    md: 'w-9 h-9 text-base rounded-[8px]',
    lg: 'w-10 h-10 text-lg rounded-[10px]',
    xl: 'w-12 h-12 text-xl rounded-[12px]',
  };

  const textSizeClasses = {
    sm: 'text-[15px]',
    md: 'text-[17px]',
    lg: 'text-[19px]',
    xl: 'text-2xl',
  };

  const tileClasses =
    tone === 'dark'
      ? 'bg-[var(--color-emerald-mint)] text-[var(--color-emerald-base)]'
      : 'bg-[var(--color-emerald-primary)] text-white';

  const textClasses =
    tone === 'dark' ? 'text-white' : 'text-[var(--color-ink)]';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center font-display font-bold tracking-tight select-none shrink-0',
          tileClasses,
          sizeClasses[size]
        )}
        aria-hidden="true"
      >
        H
      </span>

      {showText && (
        <span
          className={cn(
            'font-display font-bold tracking-tight leading-none',
            textClasses,
            textSizeClasses[size]
          )}
        >
          HireHunt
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
