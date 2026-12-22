/**
 * Company logo derivation.
 *
 * A job's apply/source URL only yields a company domain when it points at the
 * company's own site. Aggregator and ATS hosts (Adzuna, Greenhouse, Lever, …)
 * are blocklisted: their favicon is the aggregator's/ATS's logo, not the
 * employer's, and showing it would misattribute the job. Anything unusable
 * returns null and the UI falls back to an initials avatar.
 */

const BLOCKED_HOST_SUFFIXES = [
  // Job aggregators / boards
  'adzuna.com', 'adzuna.in', 'jooble.org', 'jobicy.com', 'himalayas.app',
  'indeed.com', 'indeed.co.in', 'linkedin.com', 'naukri.com', 'foundit.in',
  'shine.com', 'internshala.com', 'wellfound.com', 'angel.co', 'cutshort.io',
  'hirist.tech', 'hirist.com', 'instahyre.com', 'apna.co', 'workindia.in',
  'glassdoor.com', 'glassdoor.co.in', 'ziprecruiter.com', 'monster.com',
  'timesjobs.com', 'freshersworld.com', 'unstop.com', 'google.com',
  // ATS / recruiting platforms
  'greenhouse.io', 'lever.co', 'ashbyhq.com', 'workable.com',
  'smartrecruiters.com', 'bamboohr.com', 'recruitee.com', 'breezy.hr',
  'jazzhr.com', 'myworkdayjobs.com', 'successfactors.com', 'successfactors.eu',
  'taleo.net', 'icims.com', 'jobvite.com', 'zohorecruit.com', 'zohorecruit.in',
  'freshteam.com', 'keka.com', 'darwinbox.com', 'darwinbox.in', 'greythr.com',
  'personio.com', 'personio.de', 'teamtailor.com', 'rippling.com',
  'gusto.com', 'paylocity.com', 'ultipro.com', 'dayforcehcm.com',
];

const STRIPPABLE_SUBDOMAINS = new Set([
  'www', 'careers', 'career', 'jobs', 'job', 'apply', 'recruiting',
  'recruitment', 'talent', 'work', 'hiring', 'join',
]);

function isBlockedHost(hostname: string): boolean {
  return BLOCKED_HOST_SUFFIXES.some(
    (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`),
  );
}

/** Company domain from an apply/source URL, or null when it cannot be trusted
 *  to be the company's own domain. */
export function companyDomainFromUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  let hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  // Reject IPs, localhost and single-label hosts.
  if (!hostname.includes('.') || hostname === 'localhost') return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(':')) return null;
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(hostname)) return null;
  if (isBlockedHost(hostname)) return null;
  const labels = hostname.split('.');
  while (labels.length > 2 && STRIPPABLE_SUBDOMAINS.has(labels[0])) labels.shift();
  hostname = labels.join('.');
  return isBlockedHost(hostname) ? null : hostname;
}

/** First usable company domain across candidate URLs (apply, then source). */
export function companyDomain(
  ...urls: Array<string | null | undefined>
): string | null {
  for (const url of urls) {
    const domain = companyDomainFromUrl(url);
    if (domain) return domain;
  }
  return null;
}

/**
 * Favicon URL for a domain, or null. DuckDuckGo's icon service 404s for
 * domains with no favicon, which lets the component fall back to initials
 * via onError (Google's s2 service instead returns a generic globe).
 * CSP already allows https: images; no extra host allowlist needed.
 */
export function companyLogoUrl(
  ...urls: Array<string | null | undefined>
): string | null {
  const domain = companyDomain(...urls);
  return domain ? `https://icons.duckduckgo.com/ip3/${domain}.ico` : null;
}

export function companyInitials(company: string): string {
  const words = (company ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CO';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
