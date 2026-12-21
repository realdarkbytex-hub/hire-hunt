'use client';

import { forwardRef, HTMLAttributes, useRef } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

interface ShinyTextProps extends HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  className?: string;
  speed?: 'slow' | 'medium' | 'fast';
}

export const ShinyText = forwardRef<HTMLSpanElement, ShinyTextProps>(
  ({ children, className, speed = 'slow', ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        'inline-block bg-gradient-to-r from-[#2F6BFF] via-[#93C5FD] to-[#5A4CF5] bg-clip-text text-transparent',
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
);

ShinyText.displayName = 'ShinyText';

interface ShimmerButtonProps extends HTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const ShimmerButton = forwardRef<HTMLButtonElement, ShimmerButtonProps>(
  ({ children, className, leftIcon, rightIcon, loading = false, size = 'md', ...props }, ref) => {
    const sizeClasses = {
      sm: 'px-3.5 py-2 text-body-sm gap-1.5',
      md: 'px-5 py-2.5 text-body-sm gap-2',
      lg: 'px-7 py-3 text-body gap-2.5',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'shimmer-button btn-primary bg-gradient-to-r from-[#2F6BFF] to-[#5A4CF5] hover:brightness-110 text-white font-medium relative overflow-hidden inline-flex items-center justify-center rounded-[10px] leading-none active:scale-[0.98] cursor-pointer',
          'transition-all duration-fast ease-out',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E0E]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          sizeClasses[size],
          className
        )}
        disabled={loading}
        aria-busy={loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4 text-white relative z-10" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {!loading && leftIcon && <span className="relative z-10 text-white" aria-hidden="true">{leftIcon}</span>}
        <span className="relative z-10 text-white font-medium btn-primary-text">{children}</span>
        {!loading && rightIcon && <span className="relative z-10 text-white" aria-hidden="true">{rightIcon}</span>}
      </button>
    );
  }
);

ShimmerButton.displayName = 'ShimmerButton';

interface SpotlightGlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
}

export const SpotlightGlassCard = forwardRef<HTMLDivElement, SpotlightGlassCardProps>(
  ({ children, className, hoverable = true, style, ...props }, ref) => {
    const internalRef = useRef<HTMLDivElement>(null);

    const setRefs = (node: HTMLDivElement | null) => {
      internalRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!hoverable || !internalRef.current) return;
      const rect = internalRef.current.getBoundingClientRect();
      internalRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      internalRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    };

    const handleMouseLeave = () => {
      if (!hoverable || !internalRef.current) return;
      internalRef.current.style.setProperty('--mouse-x', '50%');
      internalRef.current.style.setProperty('--mouse-y', '50%');
    };

    return (
      <div
        ref={setRefs}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn(
          'spotlight-glass-card glass-card rounded-[14px] overflow-hidden',
          hoverable && 'transition-all duration-normal ease-out',
          className
        )}
        style={style}
        {...props}
      >
        <div className="spotlight-content relative z-10">{children}</div>
      </div>
    );
  }
);

SpotlightGlassCard.displayName = 'SpotlightGlassCard';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'strong' | 'surface';
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ children, className, variant = 'default', hover = false, padding = 'none', ...props }, ref) => {
    const variants = {
      default: 'glass-card',
      strong: 'glass-strong-surface',
      surface: 'glass-surface',
    };

    const paddingClasses = {
      none: '',
      sm: 'p-3',
      md: 'p-5',
      lg: 'p-7',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-[14px] overflow-hidden transition-all duration-normal ease-out',
          variants[variant],
          hover && 'hover:border-[#5A4CF5]/45',
          paddingClasses[padding],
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

interface GlassNavbarProps extends HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  className?: string;
}

export const GlassNavbar = forwardRef<HTMLElement, GlassNavbarProps>(
  ({ children, className, ...props }, ref) => (
    <nav ref={ref} className={cn('glass-navbar sticky top-0 z-40', className)} {...props}>
      {children}
    </nav>
  )
);

GlassNavbar.displayName = 'GlassNavbar';

export function AmbientGlow({ className }: { className?: string }) {
  return <div className={cn('ambient-glow', className)} aria-hidden="true" />;
}

interface NavPillProps extends HTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  isActive?: boolean;
  className?: string;
  leftIcon?: React.ReactNode;
}

export const NavPill = forwardRef<HTMLButtonElement, NavPillProps>(
  ({ children, isActive = false, className, leftIcon, ...props }, ref) => (
    // @ts-expect-error motion/react types incompatibility with HTMLButtonElement
    <motion.button
      ref={ref}
      layoutId={isActive ? 'activeNavTab' : undefined}
      className={cn(
        'flex items-center gap-2 px-3.5 py-2 rounded-[10px] text-body-sm font-medium leading-none whitespace-nowrap transition-colors duration-fast ease-out cursor-pointer',
        isActive ? 'nav-pill-active text-white' : 'text-[#8C8C8C] hover:text-white hover:bg-[#1D1D1D]',
        className
      )}
      whileTap={{ scale: 0.98 }}
      {...props}
    >
      {leftIcon && <span aria-hidden="true">{leftIcon}</span>}
      <span className={isActive ? 'font-semibold' : ''}>{children}</span>
    </motion.button>
  )
);

NavPill.displayName = 'NavPill';

interface ChipProps extends HTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  isActive?: boolean;
  className?: string;
  leftIcon?: React.ReactNode;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(
  ({ children, isActive = false, className, leftIcon, ...props }, ref) => (
    // @ts-expect-error motion/react types incompatibility with HTMLButtonElement
    <motion.button
      ref={ref}
      className={cn(
        'chip-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-caption font-medium whitespace-nowrap transition-colors duration-200 ease-out cursor-pointer',
        isActive ? 'filter-pill-active text-white' : 'filter-pill',
        className
      )}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      {...props}
    >
      {leftIcon && <span aria-hidden="true">{leftIcon}</span>}
      {children}
    </motion.button>
  )
);

Chip.displayName = 'Chip';
