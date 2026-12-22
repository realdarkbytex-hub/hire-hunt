import { describe, expect, it, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LABELS, LANG_KEY, formatLabel, resolveLang, t, tf, type LabelKey } from '@/lib/prefs';
import { AppPrefsProvider, Tr, usePrefs } from '@/components/providers/AppPrefs';

const keys = Object.keys(LABELS.en) as LabelKey[];
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('Hindi dictionary completeness', () => {
  it('en/hi have identical keys, no blank strings, matching placeholders', () => {
    expect(Object.keys(LABELS.hi).sort()).toEqual([...keys].sort());
    expect(keys.length).toBeGreaterThan(150);
    for (const k of keys) {
      expect(LABELS.en[k].trim(), k).not.toBe('');
      expect(LABELS.hi[k].trim(), k).not.toBe('');
      expect(placeholders(LABELS.hi[k]), k).toEqual(placeholders(LABELS.en[k]));
    }
  });

  it('core main-UI strings are actually translated, not English fallback', () => {
    const core: LabelKey[] = [
      'jobs', 'heroTitle', 'heroSub', 'searchJobs', 'searchWhat', 'filters',
      'experience', 'workMode', 'datePosted', 'apply', 'share', 'clearAll',
      'noMatchingRoles', 'footerNeverPay', 'footerExplore', 'allJobs',
      'companiesHiring', 'salaryInsights', 'curatedCollections', 'industryTitle',
      'loadMore', 'sortBy', 'newestFirst', 'closeFilters', 'savedOnly',
    ];
    for (const k of core) expect(LABELS.hi[k], k).not.toBe(LABELS.en[k]);
    // Identical hi values are only loanwords/proper nouns used as-is in Hinglish.
    const identical = keys.filter((k) => LABELS.hi[k] === LABELS.en[k]);
    expect(identical.length).toBeLessThan(keys.length / 2);
  });

  it('tf fills placeholders in both languages, unknown stays visible', () => {
    expect(tf('en', 'loadMore', { n: 5 })).toBe('Load more roles (5 remaining)');
    expect(tf('hi', 'loadMore', { n: 5 })).toContain('5');
    expect(tf('hi', 'saveJob', { title: 'Sales Exec' })).toContain('Sales Exec');
    expect(formatLabel('Hi {name}', {})).toBe('Hi {name}');
    expect(t('hi', 'searchJobs')).toBe('Jobs khojo');
  });

  it('main surfaces are wired to the dictionary (no hard-coded English left)', () => {
    const read = (f: string) => readFileSync(f, 'utf8');
    expect(read('src/app/HomePageClient.tsx')).toContain("tr('heroTitle')");
    expect(read('src/app/HomePageClient.tsx')).not.toContain('>Filters</span>');
    expect(read('src/components/jobs/FilterPanel.tsx')).toContain("tr('experience')");
    expect(read('src/components/jobs/JobCard.tsx')).toContain("tr('summaryOnly')");
    expect(read('src/components/jobs/JobList.tsx')).toContain("tr('noMatchingRoles')");
    expect(read('src/components/layout/Footer.tsx')).toContain('k="footerNeverPay"');
    expect(read('src/components/layout/Header.tsx')).toContain("tr(item.label)");
  });
});

function Probe() {
  const { lang, toggleLang, tr } = usePrefs();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span>{tr('searchJobs')}</span>
      <Tr k="footerNeverPay" />
      <button type="button" onClick={toggleLang}>toggle</button>
    </div>
  );
}

describe('Hindi toggle persistence', () => {
  beforeEach(() => localStorage.clear());

  it('stored hi is restored on mount and toggle persists to localStorage', async () => {
    localStorage.setItem(LANG_KEY, 'hi');
    const first = render(<AppPrefsProvider><Probe /></AppPrefsProvider>);
    await waitFor(() => expect(screen.getByTestId('lang')).toHaveTextContent('hi'));
    expect(screen.getByText('Jobs khojo')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('hi');

    fireEvent.click(screen.getByText('toggle'));
    await waitFor(() => expect(screen.getByTestId('lang')).toHaveTextContent('en'));
    expect(localStorage.getItem(LANG_KEY)).toBe('en');
    first.unmount();

    localStorage.setItem(LANG_KEY, 'hi');
    render(<AppPrefsProvider><Probe /></AppPrefsProvider>);
    await waitFor(() => expect(screen.getByText('Jobs khojo')).toBeInTheDocument());
  });

  it('junk stored value falls back to English', () => {
    expect(resolveLang('junk')).toBe('en');
    expect(resolveLang(null)).toBe('en');
  });

});
