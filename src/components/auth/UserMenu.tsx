'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { LogIn, LogOut, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UserMenuProps {
  variant?: 'light' | 'dark';
  mobile?: boolean;
  onNavigate?: () => void;
}

export function UserMenu({
  variant = 'dark',
  mobile = false,
  onNavigate,
}: UserMenuProps) {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    // SSR/loading state reserves the Sign in pill's size and text so it
    // never renders as a blank pill before hydration.
    return (
      <Link
        href="/sign-in"
        onClick={onNavigate}
        className={cn(
          'inline-flex items-center justify-center gap-2 min-h-[44px] md:min-h-[40px] px-4 rounded-[8px] text-[14px] font-medium whitespace-nowrap',
          mobile && 'w-full',
          variant === 'dark'
            ? 'bg-[var(--color-emerald-mint)] text-[var(--color-emerald-base)] font-semibold'
            : 'bg-[var(--color-emerald-primary)] text-white font-semibold'
        )}
      >
        <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Sign in</span>
      </Link>
    );
  }

  if (session?.user) {
    const displayName = session.user.name || session.user.email?.split('@')[0] || 'Profile';

    return (
      <div className={cn(mobile ? 'flex flex-col gap-2 w-full' : 'flex items-center gap-2 shrink-0')}>
        <Link
          href="/profile"
          onClick={onNavigate}
          className={cn(
            'inline-flex items-center gap-2 min-h-[44px] md:min-h-[40px] px-3 rounded-[8px] text-[14px] font-medium transition-colors',
            mobile && 'w-full',
            variant === 'dark'
              ? 'text-white bg-white/10 hover:bg-white/16'
              : 'text-[var(--color-ink)] bg-[var(--color-surface-muted)] hover:bg-[var(--color-border)]'
          )}
        >
          <User className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="max-w-[140px] truncate">{displayName}</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            void signOut({ callbackUrl: '/' });
          }}
          className={cn(
            'inline-flex items-center gap-2 min-h-[44px] md:min-h-[40px] px-3 rounded-[8px] text-[14px] font-medium transition-colors cursor-pointer',
            mobile && 'w-full',
            variant === 'dark'
              ? 'text-[var(--color-dark-muted)] hover:text-white hover:bg-white/10'
              : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/sign-in"
      onClick={onNavigate}
      className={cn(
        'inline-flex items-center justify-center gap-2 min-h-[44px] md:min-h-[40px] px-4 rounded-[8px] text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]',
        mobile && 'w-full',
        variant === 'dark'
          ? 'bg-[var(--color-emerald-mint)] text-[var(--color-emerald-base)] font-semibold hover:bg-[var(--color-emerald-pale)]'
          : 'bg-[var(--color-emerald-primary)] text-white font-semibold hover:bg-[var(--color-emerald-mid)]'
      )}
    >
      <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Sign in</span>
    </Link>
  );
}
