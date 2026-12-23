import type { Application, ApplicationStatus, Job } from '@/types/job';

export type Theme = 'light' | 'dark';
export type Lang = 'en' | 'hi';
export const THEME_KEY = 'hirehunt_theme';
export const LANG_KEY = 'hirehunt_lang';

/** Stored choice wins; new visitors get Design 1 dark (Midnight Emerald). */
export function resolveTheme(stored: string | null): Theme {
  return stored === 'dark' ? 'dark' : 'light';
}
export function resolveLang(stored: string | null): Lang {
  return stored === 'hi' ? 'hi' : 'en';
}

/** Main UI labels only — job data is never translated. Hinglish, as users speak. */
export const LABELS = {
  en: {
    jobs: "Jobs", collections: "Collections", industry: "Industry",
    tracker: "Tracker", resume: "Resume", companies: "Companies",
    salary: "Salary", interview: "Interview", dashboard: "Dashboard",
    ai: "AI", more: "More", alerts: "Alerts",
    home: "HireHunt Home", mainNav: "Main navigation", mobileNav: "Mobile navigation",
    primaryNav: "Primary", openMenu: "Open navigation menu", closeMenu: "Close navigation menu",
    lightMode: "Light mode", darkMode: "Dark mode", close: "Close",
    language: "Hindi / English", heroTitle: "Every profession. Fresher first.", heroSub: "Real jobs across software, sales, healthcare, finance, HR and more in India — internships to full-time, 0–5 years. Salaries marked as estimated ranges where source pay is not disclosed.", heroImageAlt: "Young professionals working together in a modern office",
    searchJobs: "Search jobs", searchWhat: "Role, skill, or company (e.g. React, Intern)", searchWhere: "City or Remote",
    searchWhatLabel: "Role, skill, or company", searchWhereLabel: "City or Remote", rolesInCatalog: "Roles in catalog",
    locations: "Locations", trending: "Trending:", profession: "Profession:",
    professionFilter: "Profession filter", showFewer: "Show fewer", moreProfessions: "+{n} more professions",
    realJobsFirst: "{n} real jobs first · sample catalog labelled", realJobsDaily: "Real jobs, refreshed daily", sampleCatalogSoon: "Sample catalog — real ingestion coming soon",
    lastUpdated: "Last updated {date}", estimatedNote: "Estimated salaries are labelled · No paid job listings", filters: "Filters",
    fresherFriendly: "Fresher friendly", internship: "Internship", saved: "Saved",
    savedOnly: "Saved only", jobTypeFilter: "Job type filter", allTypes: "All types",
    fullTime: "Full-time", contract: "Contract", syncRoles: "Refresh listings",
    dismissNotice: "Dismiss notice", retry: "Retry", activeFilters: "Active filters",
    clearAll: "Clear all", clear: "Clear", postedChip: "Posted: {value}",
    catalogUpToDate: "Catalog is already up to date.", syncError: "Could not reach public job APIs right now. Showing catalog roles.", noSavedJobs: "You have not saved any jobs yet. Bookmark roles you like to review them here.",
    noJobsSearch: "No jobs matched your search and filters.", loadMore: "Load more roles ({n} remaining)", exploreMore: "Explore more",
    jobCollections: "Job collections", jobCollectionsSub: "Curated lists by skill, city and profession", industryNews: "Industry & career news",
    industryNewsSub: "Hiring trends and career growth updates", filterJobs: "Filter jobs", jobFilters: "Job filters",
    closeFilters: "Close filters", experience: "Experience", workMode: "Work mode",
    category: "Category", datePosted: "Date posted", location: "Location",
    skills: "Skills", anyTime: "Any time", searchCity: "Search city...",
    searchSkill: "Search skill...", filterOptions: "Filter options...", noMatches: "No matches",
    fresherFriendlyYears: "Fresher-friendly (0–1 yrs)", showRole: "Show {n} role", showRoles: "Show {n} roles",
    fresherYears: "Fresher / 0–1 Yrs", juniorYears: "Junior / 1–2 Yrs", seniorYears: "Senior / 3+ Yrs", last24h: "Last 24 Hours",
    last3d: "Last 3 Days", last7d: "Last 7 Days", last30d: "Last 30 Days",
    remote: "Remote", hybrid: "Hybrid", onsite: "On-site",
    apply: "Apply", share: "Share", loadingJobs: "Loading jobs",
    noMatchingRoles: "No matching roles found", emptyHint: "Try broadening your location, experience level, or keywords.", clearAllFilters: "Clear all filters",
    jobListings: "Job listings", roleFound: "role found", rolesFound: "roles found",
    sortBy: "Sort by", newestFirst: "Newest first", bestMatch: "Best match",
    companyAZ: "Company A–Z", titleAZ: "Title A–Z", viewMode: "View mode",
    listView: "List view", gridView: "Grid view", aiFit: "AI fit",
    sampleCatalog: "Sample catalog", verifiedSource: "Verified source", summaryOnly: "Summary only — full details on apply page",
    saveJob: "Save {title}", removeSavedJob: "Remove {title} from saved jobs", undo: "Undo",
    appliedToast: "Added to Tracker as Applied", whatsappSend: "Send on WhatsApp", copyLink: "Copy link",
    linkCopied: "Link copied", noJobsFilters: "No jobs matched your current filters.", footerExplore: "Explore",
    footerPopular: "Popular tracks", footerWorkspace: "Your workspace", allJobs: "All jobs",
    industryGrowth: "Industry & Growth", dataPipeline: "Data pipeline", fresherInternships: "Freshers & internships",
    remoteIndia: "Remote India", applicationTracker: "Application tracker", profile: "Profile",
    signIn: "Sign in", privacy: "Privacy policy", terms: "Terms of use",
    footerTagline: "Built for Indian freshers and early-career talent in every profession (0–5 years).", footerReal: "{n} real roles from company career pages and job APIs, refreshed daily{updated}. Estimated salaries are clearly labeled.", footerSample: "Explore a curated sample catalog with level-based salary estimates clearly labeled. Real job ingestion is coming soon.",
    footerNeverPay: "HireHunt never charges money for a job. Never pay anyone for an offer letter.", footerCopyright: "© {year} HireHunt. Built for Indian freshers and early-career talent.", jobSources: "Job sources:",
    companyCareerPages: "Company career pages", sampleUntilReal: "Sample catalog shown until real ingestion runs.", companiesHiring: "Companies hiring",
    companiesSub: "{n} companies with open roles right now. Salary ranges use disclosed salaries only.", searchCompany: "Search company", searchCompanyPlaceholder: "Search company…",
    search: "Search", openRole: "open role", openRoles: "open roles",
    salaryNotDisclosed: "Salary not disclosed", disclosed: "disclosed", noCompanyMatch: "No company matches “{q}”.",
    salaryInsights: "Salary insights", salarySub: "Medians from {disclosed} disclosed salaries across {roles} real roles. Predicted/estimated salaries are counted separately and never mixed into medians.", byProfession: "By profession",
    byCity: "By city (5+ roles)", perYearMedian: "/yr median", noDisclosedSalaries: "No disclosed salaries yet.",
    estimatedExcluded: "{n} estimated (excluded)", role: "role", roles: "roles",
    curatedCollections: "Curated Collections", collectionsSub: "Browse roles by region, tech stack, or role track", collectionsCount: "{n} collections",
    all: "All", regions: "Regions", techStacks: "Tech Stacks",
    roleTracks: "Role Tracks", noCollections: "No collections found for this category.", backToCollections: "Back to collections",
    industryTitle: "Job Industry & Career Growth", industrySub: "Recent tech market news, career growth roadmaps, skill demand rankings, and open zero-auth job APIs", refreshPulse: "Refresh Pulse",
    exploreJobs: "Explore Jobs", industryPulse: "Industry Pulse", careerGrowth: "Career Growth",
    publicApis: "Public APIs", poweredBy: "Powered by public-apis", posted: "Posted", viewSimilar: "View similar jobs", fresherYr: "Fresher (0–1 yr)", juniorYrs: "Junior (1–2 yrs)", seniorYrs: "Senior (3+ yrs)", syncedRoles: "Synced {n} roles from public job APIs.", scamChecker: "Job scam checker", shareToday: "Share today’s jobs",
  },
  hi: {
    jobs: "Naukri", collections: "Collections", industry: "Industry",
    tracker: "Tracker", resume: "Resume", companies: "Companies",
    salary: "Salary", interview: "Interview", dashboard: "Dashboard",
    ai: "AI", more: "Aur", alerts: "Alerts",
    home: "HireHunt Home", mainNav: "Main navigation", mobileNav: "Mobile navigation",
    primaryNav: "Main navigation", openMenu: "Menu kholo", closeMenu: "Menu band karo",
    lightMode: "Light mode", darkMode: "Dark mode", close: "Band karo",
    language: "Hindi / English", heroTitle: "Har profession. Fresher pehle.", heroSub: "Software, sales, healthcare, finance, HR aur baaki sab fields ki asli jobs India mein — internship se full-time, 0–5 saal. Jahan salary pakki nahi, wahan estimated likha hai.", heroImageAlt: "Modern office mein saath kaam karte young professionals",
    searchJobs: "Jobs khojo", searchWhat: "Role, skill, ya company (jaise React, Intern)", searchWhere: "City ya Remote",
    searchWhatLabel: "Role, skill, ya company", searchWhereLabel: "City ya Remote", rolesInCatalog: "Catalog mein roles",
    locations: "Locations", trending: "Trending:", profession: "Profession:",
    professionFilter: "Profession filter", showFewer: "Kam dikhao", moreProfessions: "+{n} aur professions",
    realJobsFirst: "{n} asli jobs pehle · sample catalog alag se likha hai", realJobsDaily: "Asli jobs, roz refresh hoti hain", sampleCatalogSoon: "Sample catalog — asli jobs jald aa rahi hain",
    lastUpdated: "Aakhri update {date}", estimatedNote: "Estimated salary alag se likhi hai · Koi paid job listing nahi", filters: "Filters lagao",
    fresherFriendly: "Fresher friendly", internship: "Internship", saved: "Saved",
    savedOnly: "Sirf saved", jobTypeFilter: "Job type filter", allTypes: "Sab types",
    fullTime: "Full-time", contract: "Contract", syncRoles: "Listings refresh karo",
    dismissNotice: "Notice band karo", retry: "Phir try karo", activeFilters: "Chalu filters",
    clearAll: "Sab clear karo", clear: "Clear karo", postedChip: "Post hua: {value}",
    catalogUpToDate: "Catalog pehle se up to date hai.", syncError: "Abhi public job APIs nahi mil rahi. Catalog roles dikha rahe hain.", noSavedJobs: "Abhi koi job save nahi ki hai. Pasand aaye roles bookmark karo, yahan dikhenge.",
    noJobsSearch: "Tumhari search aur filters se koi job match nahi hui.", loadMore: "Aur roles dikhao ({n} baaki)", exploreMore: "Aur dekho",
    jobCollections: "Job collections", jobCollectionsSub: "Skill, city aur profession ke hisaab se chuni hui lists", industryNews: "Industry aur career news",
    industryNewsSub: "Hiring trends aur career growth updates", filterJobs: "Jobs filter karo", jobFilters: "Job filters",
    closeFilters: "Filters band karo", experience: "Anubhav", workMode: "Kaam ka tareeka",
    category: "Category", datePosted: "Post kab hua", location: "Location",
    skills: "Skills", anyTime: "Kabhi bhi", searchCity: "City khojo...",
    searchSkill: "Skill khojo...", filterOptions: "Options khojo...", noMatches: "Koi match nahi",
    fresherFriendlyYears: "Fresher-friendly (0–1 saal)", showRole: "{n} role dikhao", showRoles: "{n} roles dikhao",
    fresherYears: "Fresher / 0–1 Saal", juniorYears: "Junior / 1–2 Saal", seniorYears: "Senior / 3+ Saal", last24h: "Pichhle 24 Ghante",
    last3d: "Pichhle 3 Din", last7d: "Pichhle 7 Din", last30d: "Pichhle 30 Din",
    remote: "Remote", hybrid: "Hybrid", onsite: "On-site",
    apply: "Apply karo", share: "Share karo", loadingJobs: "Jobs load ho rahi hain",
    noMatchingRoles: "Koi matching role nahi mila", emptyHint: "Location, experience ya keywords thode bade karke try karo.", clearAllFilters: "Saare filters clear karo",
    jobListings: "Job listings", roleFound: "role mila", rolesFound: "roles mile",
    sortBy: "Sort karo", newestFirst: "Sabse nayi pehle", bestMatch: "Sabse best match",
    companyAZ: "Company A–Z", titleAZ: "Title A–Z", viewMode: "View mode",
    listView: "List view", gridView: "Grid view", aiFit: "AI fit",
    sampleCatalog: "Sample catalog", verifiedSource: "Pakka source", summaryOnly: "Sirf summary — poori jaankari apply page par",
    saveJob: "{title} save karo", removeSavedJob: "{title} saved jobs se hatao", undo: "Undo karo",
    appliedToast: "Tracker mein Applied add ho gaya", whatsappSend: "WhatsApp par bhejo", copyLink: "Link copy karo",
    linkCopied: "Link copy ho gaya", noJobsFilters: "Tumhare filters se koi job match nahi hui.", footerExplore: "Dekho",
    footerPopular: "Popular tracks", footerWorkspace: "Tumhara workspace", allJobs: "Saari jobs",
    industryGrowth: "Industry aur Growth", dataPipeline: "Data pipeline", fresherInternships: "Fresher aur internships",
    remoteIndia: "Remote India", applicationTracker: "Application tracker", profile: "Profile",
    signIn: "Sign in karo", privacy: "Privacy policy", terms: "Terms of use",
    footerTagline: "Indian freshers aur early-career talent ke liye, har profession mein (0–5 saal).", footerReal: "{n} asli roles company career pages aur job APIs se, roz refresh{updated}. Estimated salary alag se likhi hai.", footerSample: "Chuna hua sample catalog dekho, level ke hisaab se salary estimates alag se likhe hain. Asli jobs jald aa rahi hain.",
    footerNeverPay: "HireHunt job ke liye kabhi paise nahi leta. Offer letter ke liye kisi ko paise mat do.", footerCopyright: "© {year} HireHunt. Indian freshers aur early-career talent ke liye banaya hai.", jobSources: "Job sources:",
    companyCareerPages: "Company career pages", sampleUntilReal: "Asli jobs aane tak sample catalog dikh raha hai.", companiesHiring: "Hiring karne wali companies",
    companiesSub: "{n} companies mein abhi open roles hain. Salary range sirf disclosed salary se hai.", searchCompany: "Company khojo", searchCompanyPlaceholder: "Company khojo…",
    search: "Khojo", openRole: "open role", openRoles: "open roles",
    salaryNotDisclosed: "Salary nahi batayi gayi", disclosed: "disclosed", noCompanyMatch: "“{q}” se koi company match nahi hui.",
    salaryInsights: "Salary ki jaankari", salarySub: "{roles} asli roles ki {disclosed} disclosed salaries se median. Estimated salary alag ginni jaati hai, median mein kabhi nahi milayi jaati.", byProfession: "Profession ke hisaab se",
    byCity: "City ke hisaab se (5+ roles)", perYearMedian: "/saal median", noDisclosedSalaries: "Abhi koi disclosed salary nahi hai.",
    estimatedExcluded: "{n} estimated (alag rakhi)", role: "role", roles: "roles",
    curatedCollections: "Chune hue Collections", collectionsSub: "Region, tech stack ya role track ke hisaab se roles dekho", collectionsCount: "{n} collections",
    all: "Sab", regions: "Regions", techStacks: "Tech Stacks",
    roleTracks: "Role Tracks", noCollections: "Is category mein koi collection nahi mila.", backToCollections: "Collections par wapas",
    industryTitle: "Job Industry aur Career Growth", industrySub: "Tech market ki taza khabar, career growth roadmaps, skill demand rankings, aur open zero-auth job APIs", refreshPulse: "Pulse refresh karo",
    exploreJobs: "Jobs dekho", industryPulse: "Industry Pulse", careerGrowth: "Career Growth",
    publicApis: "Public APIs", poweredBy: "Public-apis se chalta hai", posted: "Post hua", viewSimilar: "Aisi hi jobs dekho", fresherYr: "Fresher (0–1 saal)", juniorYrs: "Junior (1–2 saal)", seniorYrs: "Senior (3+ saal)", syncedRoles: "Public job APIs se {n} roles sync ho gaye.", scamChecker: "Job scam checker", shareToday: "Aaj ki jobs share karo",
  },
} as const;
export type LabelKey = keyof (typeof LABELS)['en'];
export const t = (lang: Lang, key: LabelKey): string =>
  LABELS[lang]?.[key] ?? LABELS.en[key] ?? String(key ?? '');
/** Fill {name} placeholders; unknown placeholders stay visible, never blank. */
export function formatLabel(template: string | null | undefined, vars: Record<string, string | number> = {}): string {
  return (template ?? '').replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}
export const tf = (lang: Lang, key: LabelKey, vars?: Record<string, string | number>): string =>
  formatLabel(t(lang, key), vars);

/** Badge only from real signals on the listing itself — never inferred company behaviour. */
export function fresherBadge(job: Pick<Job, 'experienceLevel' | 'title'>): 'internship' | 'fresherFriendly' | null {
  if (job.experienceLevel === 'internship') return 'internship';
  if (job.experienceLevel === 'fresher') return 'fresherFriendly';
  if (/\b0\s*[–-]\s*1\s*(yr|year)/i.test(job.title)) return 'fresherFriendly';
  return null;
}

export function jobShareUrl(slug: string, origin = 'https://gethirehunt.dev'): string {
  return `${origin}/jobs/${slug}`;
}
export function jobShareText(job: Pick<Job, 'title' | 'company' | 'location'>, url: string): string {
  return `${job.title} at ${job.company} (${job.location}) — View on HireHunt: ${url}`;
}
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Upsert an Applied entry; never downgrades interview/offer. Returns undo info. */
export function markApplied(apps: Application[], job: Pick<Job, 'id' | 'slug'>, now = new Date().toISOString()):
  { apps: Application[]; previous: Application | null; changed: boolean } {
  const existing = apps.find((a) => a.jobId === job.id) ?? null;
  if (existing && ['applied', 'interview', 'offer'].includes(existing.status)) {
    return { apps, previous: existing, changed: false };
  }
  const entry: Application = existing
    ? { ...existing, status: 'applied', updatedAt: now }
    : { id: `applied-${job.id}`, jobId: job.id, jobSlug: job.slug, status: 'applied', appliedAt: now, updatedAt: now, notes: '' };
  return { apps: [entry, ...apps.filter((a) => a.jobId !== job.id)], previous: existing, changed: true };
}
export function undoApplied(apps: Application[], jobId: string, previous: Application | null): Application[] {
  const rest = apps.filter((a) => a.jobId !== jobId);
  return previous ? [previous, ...rest] : rest;
}

export interface DashboardSummary {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  resumeCompleteness: number; // 0-100
  alertCount: number;
  skillCount: number;
}
export function dashboardSummary(apps: Application[], resumeFields: boolean[], alertCount: number, skillCount: number): DashboardSummary {
  const byStatus: Record<ApplicationStatus, number> = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
  apps.forEach((a) => { if (a.status in byStatus) byStatus[a.status]++; });
  const resumeCompleteness = resumeFields.length
    ? Math.round((resumeFields.filter(Boolean).length / resumeFields.length) * 100) : 0;
  return { total: apps.length, byStatus, resumeCompleteness, alertCount, skillCount };
}

/** Recommended = real catalog jobs matching user skills, best fit first. */
export function recommendJobs(jobs: Job[], skills: string[], limit = 6): Job[] {
  const wanted = skills.map((s) => s.toLowerCase()).filter(Boolean);
  if (!wanted.length) return jobs.filter((j) => !j.isFulfilled).slice(0, limit);
  return jobs
    .filter((j) => !j.isFulfilled)
    .map((j) => ({ j, hits: (j.techStack ?? []).filter((s) => wanted.includes(s.toLowerCase())).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((x) => x.j);
}
