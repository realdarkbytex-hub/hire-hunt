'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'moss' | 'outline';
  size?: 'sm' | 'md';
  dot?: boolean;
  dotColor?: string;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'primary', size = 'md', dot, dotColor, className, ...props }, ref) => {
    const variants = {
      primary: 'bg-[#2F6BFF]/15 text-blue-300 border border-[#2F6BFF]/30',
      success: 'bg-blue-500/15 text-blue-300 border border-blue-400/25',
      warning: 'bg-violet-500/15 text-violet-300 border border-violet-400/25',
      danger: 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/25',
      info: 'bg-sky-500/15 text-sky-300 border border-sky-400/25',
      moss: 'bg-[#5A4CF5]/15 text-indigo-200 border border-[#5A4CF5]/30',
      outline: 'bg-[#1D1D1D] text-[#A1A1AA] border border-white/10',
    };

    const sizes = {
      sm: 'px-2 py-0.5 text-[0.6875rem]',
      md: 'px-2.5 py-0.5 text-caption',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full font-medium transition-colors duration-fast',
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
