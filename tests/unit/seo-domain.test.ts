import { describe, it, expect } from 'vitest';
import { SITE_URL, seoMetadata, siteJsonLd, breadcrumbJsonLd, sitemapEntries } from '@/lib/phase5';
import robots from '@/app/robots';
describe('SEO domain', () => {
  it('canonical base gethirehunt.dev', () => {
    expect(SITE_URL).toBe('https://gethirehunt.dev');
    const m:any = seoMetadata('Sales Jobs','d','/sales-jobs');
    expect(m.alternates.canonical).toBe('https://gethirehunt.dev/sales-jobs');
    expect(m.alternates.languages['en-IN']).toBe(m.alternates.canonical);
    expect(m.openGraph.url).toContain('gethirehunt.dev');
  });
  it('organization website searchaction', () => {
    const g:any = siteJsonLd();
    expect(g['@graph'].map((x:any)=>x['@type'])).toEqual(['Organization','WebSite']);
    expect(g['@graph'][1].potentialAction['@type']).toBe('SearchAction');
  });
  it('breadcrumb + robots + sitemap domain', () => {
    expect((breadcrumbJsonLd([{name:'Home',path:''}]) as any).itemListElement[0].item).toBe('https://gethirehunt.dev');
    const r:any = robots();
    expect(r.sitemap).toBe('https://gethirehunt.dev/sitemap.xml');
    expect(r.rules[0].disallow).toContain('/dashboard');
    expect(sitemapEntries([])[0].url).toBe('https://gethirehunt.dev');
  });
});
