'use client';

import { useState } from 'react';
import { companyInitials, companyLogoUrl } from '@/lib/company-logo';
import { cn } from '@/lib/utils';

interface CompanyLogoProps {
  company: string;
  /** Candidate URLs to derive the company domain from (apply, then source). */
  applyUrl?: string | null;
  sourceUrl?: string | null;
  className?: string;
}

/**
 * Company favicon over an initials tile. Initials render first/always, so a
 * missing, blocked or failed favicon degrades to the existing initials
 * avatar with no layout shift. Decorative: the company name sits beside it.
 */
export function CompanyLogo({ company, applyUrl, sourceUrl, className }: CompanyLogoProps) {
  const logoUrl = companyLogoUrl(applyUrl, sourceUrl);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showLogo = logoUrl !== null && failedUrl !== logoUrl;

  return (
    <div
      className={cn(
        'hh-company-tile relative shrink-0 overflow-hidden rounded-[10px] flex items-center justify-center font-display font-bold select-none',
        className ?? 'w-11 h-11 sm:w-12 sm:h-12 text-[14px]',
      )}
      aria-hidden="true"
    >
      <span>{companyInitials(company)}</span>
      {showLogo && (
        // Plain <img>: next/image optimisation adds nothing for a 64px
        // third-party favicon and would need the host allowlisted.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={logoUrl}
          src={logoUrl}
          alt=""
          width={64}
          height={64}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl)}
          className="absolute inset-0 h-full w-full bg-[var(--color-surface)] object-contain p-1.5"
        />
      )}
    </div>
  );
}
