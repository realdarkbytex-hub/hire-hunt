import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import {
  companyDomain,
  companyDomainFromUrl,
  companyInitials,
  companyLogoUrl,
} from '@/lib/company-logo';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';

describe('company logo domain derivation', () => {
  it('uses the company own domain, stripping careers/jobs/www subdomains', () => {
    expect(companyDomainFromUrl('https://careers.zoho.com/jobs/123')).toBe('zoho.com');
    expect(companyDomainFromUrl('https://www.freshworks.com/company/careers')).toBe('freshworks.com');
    expect(companyDomainFromUrl('https://jobs.razorpay.com/apply')).toBe('razorpay.com');
    expect(companyLogoUrl('https://careers.zoho.com/jobs/1'))
      .toBe('https://icons.duckduckgo.com/ip3/zoho.com.ico');
  });

  it('never attributes aggregator/ATS favicons to the company', () => {
    for (const url of [
      'https://www.adzuna.in/details/123',
      'https://boards.greenhouse.io/acme/jobs/1',
      'https://jobs.lever.co/acme/abc',
      'https://jobs.ashbyhq.com/acme/abc',
      'https://www.linkedin.com/jobs/view/1',
      'https://www.naukri.com/job-listings-1',
      'https://himalayas.app/companies/acme/jobs/1',
      'https://acme.myworkdayjobs.com/careers',
    ]) {
      expect(companyDomainFromUrl(url), url).toBeNull();
    }
    // Falls through to the next candidate URL.
    expect(companyDomain('https://www.adzuna.in/details/1', 'https://careers.zoho.com/jobs/1'))
      .toBe('zoho.com');
  });

  it('rejects unsafe/unusable URLs (sample jobs have empty applyUrl)', () => {
    for (const url of ['', null, undefined, 'not a url', 'http://zoho.com/jobs',
      'javascript:alert(1)', 'https://localhost/jobs', 'https://127.0.0.1/jobs',
      'https://intranet/jobs']) {
      expect(companyDomainFromUrl(url as string)).toBeNull();
    }
    expect(companyLogoUrl('', '')).toBeNull();
  });

  it('initials fallback matches the previous tile behaviour', () => {
    expect(companyInitials('Zoho Corporation')).toBe('ZC');
    expect(companyInitials('Razorpay')).toBe('RA');
    expect(companyInitials('  ')).toBe('CO');
  });
});

describe('CompanyLogo component', () => {
  it('renders favicon over initials for a company domain', () => {
    const { container } = render(
      <CompanyLogo company="Zoho Corporation" applyUrl="https://careers.zoho.com/jobs/1" />,
    );
    expect(container.textContent).toContain('ZC');
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://icons.duckduckgo.com/ip3/zoho.com.ico');
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer');
  });

  it('falls back to initials when the favicon fails to load', () => {
    const { container } = render(
      <CompanyLogo company="Zoho Corporation" applyUrl="https://careers.zoho.com/jobs/1" />,
    );
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('ZC');
  });

  it('initials only for aggregator links and sample jobs', () => {
    const { container } = render(
      <CompanyLogo company="Acme Labs" applyUrl="https://www.adzuna.in/details/1" />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('AL');
  });
});
