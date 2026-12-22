import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell } from '@/components/phase5/JobMiniList';

export const metadata: Metadata = { title: 'Offline', robots: { index: false } };
export default function OfflinePage() {
  return (
    <PageShell title="You are offline" sub="HireHunt needs internet for live jobs. Your saved jobs, resume and tracker stay on this device.">
      <Link href="/" className="inline-flex items-center min-h-[44px] px-5 rounded-[10px] bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] font-semibold">Try again</Link>
    </PageShell>
  );
}
