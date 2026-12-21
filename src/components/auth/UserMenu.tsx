'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { LogIn, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';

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
    return (
      <div
        className={
          variant === 'light'
            ? 'h-8 w-20 rounded-full bg-[#1C2B26]/10 animate-pulse'
            : 'h-8 w-24 rounded-lg bg-white/10 animate-pulse'
        }
        aria-hidden="true"
      />
    );
  }

  if (session?.user) {
    const displayName = session.user.name || session.user.email?.split('@')[0] || 'Account';

    if (variant === 'light') {
      return (
        <div className={mobile ? 'flex items-center justify-between gap-2 w-full' : 'flex items-center gap-3'}>
          <Link
            href="/profile"
            onClick={onNavigate}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#1C2B26] hover:text-[#5E9C8B] transition-colors"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span className="max-w-[140px] truncate">{displayName}</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              void signOut({ callbackUrl: '/' });
            }}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#6B7A74] hover:text-[#1C2B26] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      );
    }

    return (
      <div className={mobile ? 'flex flex-col gap-2 w-full' : 'flex items-center gap-2 shrink-0'}>
        <Link href="/profile" onClick={onNavigate} className={mobile ? 'w-full' : 'inline-flex items-center'}>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<User className="h-4 w-4" />}
            className={mobile ? 'w-full justify-start gap-2' : 'whitespace-nowrap max-w-[160px]'}
          >
            <span className="truncate">{displayName}</span>
          </Button>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onNavigate?.();
            void signOut({ callbackUrl: '/' });
          }}
          leftIcon={<LogOut className="h-4 w-4" />}
          className={mobile ? 'w-full justify-start gap-2' : 'whitespace-nowrap'}
        >
          Sign Out
        </Button>
      </div>
    );
  }

  if (variant === 'light') {
    return (
      <Link
        href="/sign-in"
        onClick={onNavigate}
        className="text-[14px] font-medium text-[#6B7A74] hover:text-[#1C2B26] transition-colors"
      >
        Sign in
      </Link>
    );
  }

  return (
    <Link href="/sign-in" onClick={onNavigate} className={mobile ? 'w-full' : 'inline-flex items-center'}>
      <Button
        variant="primary"
        size="sm"
        leftIcon={<LogIn className="h-4 w-4 text-white" />}
        className={mobile ? 'w-full justify-start gap-3 btn-primary-text' : 'whitespace-nowrap'}
      >
        Sign In
      </Button>
    </Link>
  );
}
