/**
 * Display-only job title cleaner.
 *
 * Live catalog titles come from external sources and are often keyword
 * stuffed, ALL CAPS, or written as recruitment announcements. We never
 * rewrite the stored title (apply/detail honesty: original kept as
 * tooltip / "Listed as"), we only clean what cards render.
 */

const ACRONYMS = new Set([
  'PGT', 'TGT', 'PRT', 'CBSE', 'ICSE', 'CSA', 'RBB', 'HR', 'IT', 'AI',
  'ML', 'UI', 'UX', 'QA', 'SDE', 'BPO', 'KPO', 'SEO', 'SEM', 'CRM',
  'ERP', 'SAP', 'SQL', 'API', 'AWS', 'GCP', 'CEO', 'CTO', 'CFO', 'VP',
  'AVP', 'KYC', 'AML', 'GST', 'TDS', 'MBBS', 'BDS', 'BAMS', 'BHMS',
  'GNM', 'ANM', 'ICU', 'OT', 'US', 'UK', 'UAE', 'K-12',
]);

const SMALL_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'for', 'in', 'at', 'to', 'with', 'on', 'by']);

/** Exact display mappings for known keyword-stuffed live titles. */
const EXACT: Record<string, string> = {
  'airport ground staff jobs at airport freshers coimbatore': 'Airport Ground Staff',
  'pgt physics for cbse school in kalagampudi andhra pradesh': 'PGT Physics Teacher',
  'urgent hiring in ground staff at airport': 'Ground Staff',
  'airport largest jobs vacancy ground staff & ticket checker': 'Ground Staff & Ticket Checker',
  'requirements available for fresher/experience in airline jobs': 'Airline Ground Staff & Operations Associate',
  'ground staff candidate hire in airlines company': 'Airline Ground Staff',
  'airport jobs air ticketing ground staff , csa fresher job': 'Customer Service Agent (CSA) & Ticketing Staff',
  'airport jobs air ticketing ground staff, csa fresher job': 'Customer Service Agent (CSA) & Ticketing Staff',
  'operations spec': 'Operations Specialist',
  'pgt biology for cbse school in kalagampudi andhra pradesh':
    'PGT Biology for CBSE School in Kalagampudi, Andhra Pradesh',
  'rbb-imperia relationship manager': 'RBB-Imperia Relationship Manager',
  'pre-sales & training executive– mumbai , k-12 education':
    'Pre-Sales & Training Executive, K-12 Education (Mumbai)',
  'pre-sales & training executive - mumbai , k-12 education':
    'Pre-Sales & Training Executive, K-12 Education (Mumbai)',
  'air hostess / ground staff jobs in chennai airport': 'Air Hostess / Ground Staff',
};

function titleCaseWord(word: string, index: number): string {
  // Handle hyphenated parts independently: RBB-IMPERIA -> RBB-Imperia
  return word
    .split('-')
    .map((part, i) => {
      if (!part) return part;
      const upper = part.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      const lower = part.toLowerCase();
      if (index > 0 && i === 0 && SMALL_WORDS.has(lower)) return lower;
      // Preserve internal capitals already present (e.g. McDonald, eCommerce)
      if (/[a-z]/.test(part) && /[A-Z]/.test(part.slice(1))) return part;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('-');
}

function fixAllCaps(title: string): string {
  const letters = title.replace(/[^A-Za-z]/g, '');
  if (letters.length < 4) return title;
  const upperCount = (letters.match(/[A-Z]/g) ?? []).length;
  if (upperCount / letters.length < 0.7) return title;
  return title
    .split(/\s+/)
    .map((w, i) => titleCaseWord(w, i))
    .join(' ');
}

export function cleanJobTitle(raw: string | null | undefined): string {
  if (!raw) return '';
  let title = raw.replace(/\s+/g, ' ').trim();
  if (!title) return '';

  const exact = EXACT[title.toLowerCase()];
  if (exact) return exact;

  // Punctuation spacing: "Mumbai , K-12" / "Executive– Mumbai"
  title = title
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/([–—])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();

  // Recruitment-announcement prefixes
  title = title
    .replace(/^urgent hiring\s*(?:in|at|for|:|-)?\s+/i, '')
    .replace(/^hiring\s*(?:in|at|for|:|-)\s+/i, '')
    .replace(/^requirements available for\s+/i, '')
    .replace(/^vacancy\s*(?:for|:|-)\s+/i, '')
    .replace(/^job opening\s*(?:for|:|-)\s+/i, '');

  // Keyword-stuffing fragments
  title = title
    .replace(/\blargest jobs vacancy\b/gi, '')
    .replace(/\bjobs vacancy\b/gi, '')
    .replace(/\bcandidate hire in\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Trailing SEO/location tails: "… Jobs in Chennai Airport", "… Fresher Job"
  title = title
    .replace(/\s+jobs?\s+(?:in|at)\s+[\w\s]+$/i, (m) =>
      // Only strip when a real role remains before it.
      title.length - m.length >= 8 ? '' : m,
    )
    .replace(/\s+(?:fresher|freshers)\s+jobs?$/i, '')
    .replace(/\s+jobs?$/i, (m) => (title.length - m.length >= 12 ? '' : m))
    .trim();

  // Clipped abbreviation at end: "Operations Spec" -> "Operations Specialist"
  title = title.replace(/\bSpec\.?$/i, 'Specialist');

  title = fixAllCaps(title);

  // Re-check exact map after generic cleanup (casing variants).
  return EXACT[title.toLowerCase()] ?? title;
}

/**
 * Location + work-mode label without duplication:
 * ("Remote (India)", "Remote") -> "Remote (India)"  (not "… (Remote)")
 * ("Bengaluru", "Hybrid")       -> "Bengaluru (Hybrid)"
 */
export function formatLocationWorkMode(
  location: string | null | undefined,
  workModeLabel: string | null | undefined,
): string {
  const loc = (location ?? '').replace(/\s+/g, ' ').trim();
  const mode = (workModeLabel ?? '').trim();
  if (!loc) return mode;
  if (!mode) return loc;
  const locLower = loc.toLowerCase();
  const modeLower = mode.toLowerCase();
  if (
    locLower === modeLower ||
    locLower.includes(`(${modeLower})`) ||
    locLower.startsWith(`${modeLower} `) ||
    locLower.startsWith(`${modeLower}(`)
  ) {
    return loc;
  }
  return `${loc} (${mode})`;
}
