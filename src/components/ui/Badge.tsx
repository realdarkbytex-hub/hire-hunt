'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'moss' | 'outline' | 'amber';
  size?: 'sm' | 'md';
  dot?: boolean;
  dotColor?: string;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'primary', size = 'md', dot, dotColor, className, ...props }, ref) => {
    const variants = {
      primary: 'bg-[var(--color-emerald-pale)] text-[var(--color-emerald-base)] border border-[var(--color-primary-border)]',
      success: 'bg-[var(--color-emerald-pale)] text-[var(--color-emerald-base)] border border-[var(--color-primary-border)]',
      moss: 'bg-[var(--color-emerald-pale)] text-[var(--color-emerald-base)] border border-[var(--color-primary-border)]',
      amber: 'bg-[var(--color-emerald-mint)]/25 text-[var(--color-emerald-base)] border border-[var(--color-emerald-mid)]/35',
      warning: 'bg-[var(--color-emerald-mint)]/25 text-[var(--color-emerald-base)] border border-[var(--color-emerald-mid)]/35',
      danger: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border border-[var(--color-danger-border)]',
      info: 'bg-[var(--color-surface-muted)] text-[var(--color-emerald-deep)] border border-[var(--color-border-strong)]',
      outline: 'bg-[var(--color-surface-glass)] text-[var(--color-ink-secondary)] border border-[var(--color-border)]',
    };

    const sizes = {
      sm: 'px-2 py-0.5 text-[11px] leading-tight',
      md: 'px-2.5 py-1 text-[12px] leading-tight',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full font-medium transition-colors duration-150',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: dotColor || 'currentColor' }}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
