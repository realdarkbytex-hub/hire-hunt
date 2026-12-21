'use client';

import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
}

/**
 * Hire Hunt Brand Logo — Glass Iris crisp white tile mark
 */
export function Logo({ size = 'md', className, showText = false }: LogoProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm rounded-lg',
    md: 'w-9 h-9 text-base rounded-lg',
    lg: 'w-10 h-10 text-lg rounded-xl',
    xl: 'w-14 h-14 text-2xl rounded-2xl',
  };

  const textSizeClasses = {
    sm: 'text-[15px]',
    md: 'text-[17px]',
    lg: 'text-[19px]',
    xl: 'text-2xl',
  };

  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center bg-white text-[#0E0E0E] font-semibold shadow-[0_4px_18px_rgba(47,107,255,0.28)] select-none shrink-0',
          sizeClasses[size]
        )}
        aria-hidden="true"
      >
        H
      </span>

      {showText && (
        <span className={cn('font-display font-semibold tracking-tight text-white', textSizeClasses[size])}>
          Hire Hunt
        </span>
      )}
    </div>
  );
}

export function LogoMark({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  return <Logo size={size} className={className} showText={false} />;
}
