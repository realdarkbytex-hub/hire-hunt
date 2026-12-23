'use client';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Tr } from '@/components/providers/AppPrefs';
/** Signed-in users see Dashboard, not a Sign in link. */
export function FooterAuthLink() {
  const { status } = useSession();
  const cls = 'text-[14px] text-[var(--color-ink-secondary)] hover:text-[var(--color-emerald-primary)] transition-colors inline-flex items-center min-h-[28px]';
  if (status === 'loading') return <span className={cls} aria-hidden="true">…</span>;
  return status === 'authenticated'
    ? <Link href="/dashboard" className={cls}><Tr k="dashboard" /></Link>
    : <Link href="/sign-in" className={cls}><Tr k="signIn" /></Link>;
}
