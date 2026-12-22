import { describe, expect, it } from 'vitest';
import { formatLabel, t, tf, type LabelKey } from '@/lib/prefs';

describe('replace guard (production 500 regression)', () => {
  it('unknown label key falls back to the key, never undefined', () => {
    expect(t('en', 'Job scam checker' as LabelKey)).toBe('Job scam checker');
    expect(tf('hi', 'missing-key' as LabelKey, { n: 1 })).toBe('missing-key');
  });
  it('formatLabel tolerates undefined/null template', () => {
    expect(formatLabel(undefined)).toBe('');
    expect(formatLabel(null, { n: 2 })).toBe('');
  });
  it('footer labels exist in both languages', () => {
    expect(t('en', 'scamChecker')).toBe('Job scam checker');
    expect(t('hi', 'shareToday')).toContain('share');
  });
});
