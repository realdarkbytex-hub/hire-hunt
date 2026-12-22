'use client';

import { usePrefs } from '@/components/providers/AppPrefs';

/** Company search form (client so placeholder/aria follow the language toggle). */
export function CompanySearchForm({ q }: { q: string }) {
  const { tr } = usePrefs();
  return (
    <form action="/companies" className="mb-6 flex gap-2 max-w-md">
      <input name="q" defaultValue={q} placeholder={tr('searchCompanyPlaceholder')} aria-label={tr('searchCompany')}
        className="min-h-[44px] flex-1 rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] px-3 text-sm" />
      <button className="min-h-[44px] px-4 rounded-[10px] bg-[var(--color-primary-action)] text-[var(--color-on-primary-action)] font-semibold text-sm">{tr('search')}</button>
    </form>
  );
}
