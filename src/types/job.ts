/**
 * Hire Hunt - Core Type Definitions
 * Normalized Job schema with full type safety
 */

export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type ExperienceLevel = 'internship' | 'fresher' | 'junior';
export type Specialization =
  | 'frontend'
  | 'backend'
  | 'fullstack'
  | 'data-ai'
  | 'qa-testing'
  | 'devops-cloud'
  | 'ui-ux-design';
export type FreshnessTag = '24h' | '3d' | '7d' | '30d' | 'older';
export type GhostRiskLevel = 'verified' | 'likely' | 'stale';
export type ApplicationStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';
export type JobListingStatus = 'open' | 'filled' | 'closed';
export type JobResolutionStatus = 'open' | 'fulfilled' | 'not_found';

export interface Job {
  id: string;
  slug: string;
  title: string;
  company: string;
  companyType: 'product' | 'service' | 'startup' | 'enterprise';
  location: string;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  specialization: Specialization[];
  techStack: string[];
  postedAt: string; // ISO 8601
  /** Source date was future/invalid; postedAt is the ingestion date. Display day-only. */
  postedDateClamped?: boolean;
  lastSeenAt?: string; // ISO 8601
  status?: JobListingStatus;
  isActive?: boolean;
  isFulfilled?: boolean;
  freshnessTag: FreshnessTag;
  ghostRiskScore: number; // 0-100
  ghostRiskLevel: GhostRiskLevel;
  sourceBoard: string;
  applyUrl: string;
  description: string;
  requirements: string[];
  highlights: string[];
  salaryRange?: { min: number; max: number; currency: string; predicted?: boolean; period?: string };
  isRemoteIndia?: boolean;
  // Phase 2 real ingestion
  source?: string;
  sourceUrl?: string;
  category?: string;
  /** All categories incl. primary (multi-category, e.g. Software + AI & Automation). */
  categories?: string[];
  isSnippet?: boolean;
  isSample?: boolean;
  matchedSkills?: string[];
  missingSkills?: string[];
}

export interface Collection {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  type: 'region' | 'tech-stack' | 'role-track';
  jobCount: number;
  filters: Partial<JobFilters>;
}

export interface JobFilters {
  search?: string;
  specialization?: Specialization[];
  experienceLevel?: ExperienceLevel[];
  postedWithin?: FreshnessTag;
  ghostRiskLevel?: GhostRiskLevel[];
  workMode?: WorkMode[];
  location?: string[];
  techStack?: string[];
  companyType?: Job['companyType'][];
  category?: string[];
}

export interface PipelineStage {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  count: number;
  lastRun: string;
  duration?: number;
}

export interface CatalogMetrics {
  totalJobs: number;
  activeSources: number;
  lastSync: string;
  dailyAdded: number;
  dailyClosed: number;
  bySpecialization: Record<Specialization, number>;
  byExperienceLevel: Record<ExperienceLevel, number>;
  byWorkMode: Record<WorkMode, number>;
  byLocation: Record<string, number>;
  ghostRiskDistribution: Record<GhostRiskLevel, number>;
}

export interface SkillMatchResult {
  matchedSkills: string[];
  missingSkills: string[];
  matchPercentage: number;
  summary: string;
  bulletDrafts: string[];
}

export interface Application {
  id: string;
  jobId: string;
  jobSlug: string;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  notes: string;
  interviewDates?: string[];
  offerDetails?: string;
}

export interface UserProfile {
  skills: string[];
  projects: Array<{ name: string; description: string; techStack: string[] }>;
  experience: string;
  preferredLocations: string[];
  preferredWorkModes: WorkMode[];
}

// Search chips for hero
export const QUICK_SEARCH_CHIPS = [
  { label: 'Remote India', filters: { workMode: ['remote'], location: ['India'] } },
  { label: 'Fresher Backend', filters: { experienceLevel: ['fresher'], specialization: ['backend'] } },
  { label: 'Frontend Intern', filters: { experienceLevel: ['internship'], specialization: ['frontend'] } },
  { label: 'No Ghost Jobs', filters: { ghostRiskLevel: ['verified', 'likely'] } },
  { label: 'Full Stack', filters: { specialization: ['fullstack'] } },
  { label: 'Data & AI', filters: { specialization: ['data-ai'] } },
] as const;

// Specialization options with labels
export const SPECIALIZATION_OPTIONS: Array<{ value: Specialization; label: string; icon: string }> = [
  { value: 'frontend', label: 'Frontend', icon: 'code' },
  { value: 'backend', label: 'Backend', icon: 'server' },
  { value: 'fullstack', label: 'Full Stack', icon: 'layout' },
  { value: 'data-ai', label: 'Data & AI', icon: 'brain' },
  { value: 'qa-testing', label: 'QA / Testing', icon: 'check-circle' },
  { value: 'devops-cloud', label: 'DevOps / Cloud', icon: 'cloud' },
  { value: 'ui-ux-design', label: 'UI/UX & Design', icon: 'palette' },
];

export const EXPERIENCE_OPTIONS: Array<{ value: ExperienceLevel; label: string }> = [
  { value: 'internship', label: 'Internship' },
  { value: 'fresher', label: 'Fresher / 0–1 Yrs' },
  { value: 'junior', label: 'Junior / 1–2 Yrs' },
];

export const FRESHNESS_OPTIONS: Array<{ value: FreshnessTag; label: string }> = [
  { value: '24h', label: 'Last 24 Hours' },
  { value: '3d', label: 'Last 3 Days' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
];

export const GHOST_RISK_OPTIONS: Array<{ value: GhostRiskLevel; label: string; color: string }> = [
  { value: 'verified', label: 'Verified Fresh', color: 'green' },
  { value: 'likely', label: 'Likely Active', color: 'yellow' },
  { value: 'stale', label: 'Stale Warning', color: 'red' },
];

export const WORK_MODE_OPTIONS: Array<{ value: WorkMode; label: string }> = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-site' },
];

export const APPLICATION_STATUS_OPTIONS: Array<{ value: ApplicationStatus; label: string; color: string }> = [
  { value: 'saved', label: 'Saved', color: 'blue' },
  { value: 'applied', label: 'Applied', color: 'purple' },
  { value: 'interview', label: 'Interview', color: 'orange' },
  { value: 'offer', label: 'Offer', color: 'green' },
  { value: 'rejected', label: 'Rejected', color: 'red' },
];

// Popular tech stack tags
export const POPULAR_TECH_STACK = [
  'React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'SQL', 'PostgreSQL',
  'MongoDB', 'AWS', 'Docker', 'Kubernetes', 'GraphQL', 'REST API', 'Next.js',
  'Vue.js', 'Angular', 'Express', 'FastAPI', 'Django', 'Spring Boot', 'Go',
  'Java', 'C#', '.NET', 'Redis', 'Kafka', 'RabbitMQ', 'Git', 'CI/CD',
  'Jest', 'Cypress', 'Playwright', 'Tailwind CSS', 'Styled Components',
  'Figma', 'Sketch', 'Adobe XD', 'Notion', 'Jira', 'Linear',
] as const;