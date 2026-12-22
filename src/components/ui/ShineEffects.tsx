'use client';

import { cn } from '@/lib/utils';
import { forwardRef, HTMLAttributes, ButtonHTMLAttributes } from 'react';

/**
 * Legacy-compatible flat UI wrappers.
 * Replaces old dark glassmorphism/spotlight/shimmer effects with clean flat surfaces.
 */

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'strong' | 'surface';
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ children, variant = 'default', hover = false, padding = 'md', className, ...props }, ref) => {
    const paddings = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6' };
    const variants = {
      default: 'bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-sm)]',
      surface: 'bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-sm)]',
      elevated: 'bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-md)]',
      strong: 'bg-[var(--color-surface)] border border-[var(--color-border-strong)] shadow-[var(--shadow-md)]',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-[12px] transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
          variants[variant],
          paddings[padding],
          hover && 'card-interactive',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
GlassCard.displayName = 'GlassCard';

export const SpotlightGlassCard = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement> & { hoverable?: boolean }
>(({ children, hoverable = true, className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[var(--shadow-sm)] transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
      hoverable && 'card-interactive',
      className
    )}
    {...props}
  >
    {children}
  </div>
));
SpotlightGlassCard.displayName = 'SpotlightGlassCard';

export const GlassNavbar = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(
  ({ children, className, ...props }, ref) => (
    <header
      ref={ref}
      className={cn(
        'sticky top-0 z-40 w-full bg-[var(--color-dark)] border-b border-[var(--color-dark-border)]',
        className
      )}
      {...props}
    >
      {children}
    </header>
  )
);
GlassNavbar.displayName = 'GlassNavbar';

export const NavPill = forwardRef<
  HTMLSpanElement,
  HTMLAttributes<HTMLSpanElement> & { isActive?: boolean; leftIcon?: React.ReactNode }
>(({ children, isActive, leftIcon, className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      'inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-[10px] text-[14px] font-medium whitespace-nowrap transition-colors duration-150',
      isActive
        ? 'bg-white/14 text-white'
        : 'text-[var(--color-dark-muted)] hover:text-white hover:bg-white/10',
      className
    )}
    {...props}
  >
    {leftIcon && <span className="shrink-0" aria-hidden="true">{leftIcon}</span>}
    <span>{children}</span>
  </span>
));
NavPill.displayName = 'NavPill';

export const ShimmerButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    size?: 'sm' | 'md' | 'lg';
    loading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
  }
>(({ children, size = 'md', loading = false, leftIcon, rightIcon, className, disabled, ...props }, ref) => {
  const sizes = {
    sm: 'min-h-[44px] px-3.5 py-2 text-[13px]',
    md: 'min-h-[44px] px-4 py-2.5 text-[14px]',
    lg: 'min-h-[48px] px-6 py-3 text-[15px]',
  };
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[10px] font-medium bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] hover:bg-[var(--color-primary-action-hover)] transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer',
        sizes[size],
        className
      )}
      {...props}
    >
      {!loading && leftIcon && <span aria-hidden="true">{leftIcon}</span>}
      <span>{children}</span>
      {!loading && rightIcon && <span aria-hidden="true">{rightIcon}</span>}
    </button>
  );
});
ShimmerButton.displayName = 'ShimmerButton';

export const Chip = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; isActive?: boolean }
>(({ children, active = false, isActive = false, className, ...props }, ref) => {
  const selected = active || isActive;
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-[13px] font-medium border transition-colors cursor-pointer',
        selected
          ? 'bg-[var(--color-primary-action)] border-[var(--color-primary-action)] text-[var(--color-on-primary-action)]'
          : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-primary)]',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
Chip.displayName = 'Chip';

export function AmbientGlow() {
  return null;
}

export const MotionBadge = forwardRef<
  HTMLSpanElement,
  HTMLAttributes<HTMLSpanElement> & { variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' }
>(({ children, variant = 'primary', className, ...props }, ref) => {
  const variants = {
    primary: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[#C8E2DC]',
    success: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[#C8E2DC]',
    warning: 'bg-[var(--color-accent-soft)] text-[var(--color-primary)] border-[#F2D9A6]',
    danger: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger-border)]',
    info: 'bg-[var(--color-surface-muted)] text-[var(--color-ink)] border-[var(--color-border-strong)]',
  };
  return (
    <span
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
});
MotionBadge.displayName = 'MotionBadge';
