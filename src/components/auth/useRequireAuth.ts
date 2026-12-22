'use client';
import { useSession } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { signInUrl, type GateReason } from '@/lib/gate';

/** Returns guard(reason): true if signed in; guest is sent to sign-in with callback back here. */
export function useRequireAuth() {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  return (reason: GateReason): boolean => {
    if (status === 'authenticated') return true;
    if (status === 'loading') return false;
    const here = pathname + (typeof window !== 'undefined' ? window.location.search : '');
    router.push(signInUrl(here, reason));
    return false;
  };
}
