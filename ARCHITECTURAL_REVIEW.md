# HireHunt Architectural Review & Roadmap

**Project:** HireHunt — Indian Remote/Tech Job Discovery Platform  
**Date:** 2026-11-26  
**Review Type:** Comprehensive Architectural Review  
**Stack:** Next.js 15.4.6 (App Router) + React 19 + TypeScript 7 + Tailwind CSS v4 + Framer Motion + GSAP

---

## Executive Summary

HireHunt is a sophisticated job discovery platform targeting Indian tech professionals with a unique 5-stage ingestion pipeline, public API integrations, and a rich "Glass Iris" design system. The codebase demonstrates strong engineering practices: strict TypeScript, comprehensive type definitions, server/client component separation, and a well-architected data pipeline.

**Overall Assessment:** **B+** — Strong foundation with clear architectural vision, but critical gaps in persistence, authentication, testing, and production readiness that must be addressed before scaling.

---

## 1. Current Architecture Analysis

### 1.1 Folder Structure

```
/mnt/newvolume/Hirehunt
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/                # API routes (public-jobs, industry-growth)
│   │   ├── collections/        # Curated job collections
│   │   ├── industry/           # Industry pulse & career growth
│   │   ├── jobs/[slug]/        # Job detail pages (static params)
│   │   ├── pipeline/           # Pipeline visualization
│   │   ├── tracker/            # Toolkit (skill matcher + application tracker)
│   │   ├── sign-in/            # Authentication page
│   │   ├── layout.tsx          # Root layout with providers
│   │   └── page.tsx            # Home page (server component)
│   ├── components/
│   │   ├── jobs/               # Job-specific components
│   │   ├── layout/             # Header, Footer
│   │   └── ui/                 # Reusable UI primitives (ShineEffects, etc.)
│   ├── lib/
│   │   └── jobs/               # Core business logic
│   │       ├── ingestion.ts    # 5-stage pipeline (500+ lines)
│   │       ├── mock-data.ts    # 200 jobs, 52 companies, 13 collections
│   │       └── public-apis.ts  # 5 public API integrations
│   └── types/
│       └── job.ts              # Comprehensive type definitions
├── public/                     # Static assets
├── package.json
├── tsconfig.json               # Strict mode, path aliases
├── next.config.ts              # Security headers, image config
├── tailwind.config.ts          # Custom design system
└── globals.css                 # Glass Iris design tokens
```

### 1.2 Core Business Logic: 5-Stage Ingestion Pipeline

**File:** `src/lib/jobs/ingestion.ts` (500+ lines)

| Stage | Function | Purpose |
|-------|----------|---------|
| 1. Ingest | `runFullPipeline()` | Fetch from mock data + public APIs |
| 2. Normalize | `normalizeJob()` | Standardize to `Job` type, infer specialization, company type, tech stack |
| 3. Enrich | `enrichJob()` | Add derived fields: freshness score, ghost risk, salary parsing, search text |
| 4. Deduplicate | `deduplicateJobs()` | Fuzzy match on title+company+location (threshold: 0.85 similarity) |
| 5. Freshness | `scoreFreshness()` | Recency + source reliability + salary transparency + company verification |

**Output:** `PipelineResult` with jobs, metrics, stage timings, and catalog analytics.

### 1.3 Data Flow Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Mock Data      │     │  Public APIs     │     │  User Input     │
│  (200 jobs)     │     │  (5 sources)     │     │  (Skills/Track) │
└────────┬────────┘     └────────┬─────────┘     └────────┬────────┘
         │                       │                       │
         ▼                       ▼                       ▼
    ┌─────────────────────────────────────────────────────────────┐
    │              INGESTION PIPELINE (server)                    │
    │  Ingest → Normalize → Enrich → Deduplicate → Freshness      │
    └────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
    ┌─────────────────────────────────────────────────────────────┐
    │              SERVER COMPONENTS (RSC)                        │
    │  page.tsx → runFullPipeline() → HomePageClient             │
    │  jobs/[slug]/page.tsx → generateStaticParams                │
    │  industry/page.tsx → fetchIndustryPulse()                   │
    └────────────────────────────┬────────────────────────────────┘
                                 │
                    ┌────────────┴────────────┐
                    ▼                         ▼
         ┌─────────────────────┐    ┌─────────────────────┐
         │  CLIENT COMPONENTS  │    │  CLIENT STATE       │
         │  JobList, JobCard   │    │  localStorage       │
         │  JobDetailDrawer    │    │  - Applications     │
         │  SkillMatcher       │    │  - User Profile     │
         │  ApplicationTracker │    │  - Preferences      │
         │  PipelineView       │    │                     │
         └─────────────────────┘    └─────────────────────┘
```

### 1.4 Major Dependencies

| Category | Dependencies | Version | Purpose |
|----------|--------------|---------|---------|
| **Framework** | next, react, react-dom | 15.4.6 / 19.3.1 | App Router, Server Components |
| **Styling** | tailwindcss, clsx, tailwind-merge | 4.3.5 | Glass Iris design system |
| **Animation** | motion, gsap | 14.14.0 / 3.15.1 | Framer Motion + GSAP |
| **Validation** | zod | 4.6.7 | Schema validation |
| **Icons** | lucide-react | 0.475.0 | Icon system |
| **Dates** | date-fns | 4.1.0 | Relative time formatting |
| **Types** | typescript | 7.0.2 | Strict mode, path aliases |

---

## 2. Strengths Assessment

### 2.1 Type Safety & Developer Experience ⭐⭐⭐⭐⭐
- **Strict TypeScript** with comprehensive `job.ts` types (300+ lines)
- Discriminated unions for `WorkMode`, `ExperienceLevel`, `Specialization`
- Pipeline stages typed with `PipelineStage` enum and `PipelineMetrics`
- Zod v4 schemas ready for runtime validation
- Path aliases (`@/*`) for clean imports

### 2.2 Pipeline Architecture ⭐⭐⭐⭐⭐
- Clean 5-stage separation of concerns
- Each stage is a pure function (testable, composable)
- Rich metadata: `CatalogMetrics`, `SkillMatchResult`, `GhostRiskLevel`
- Fuzzy deduplication with configurable similarity threshold
- Freshness scoring with multi-factor algorithm

### 2.3 Design System ⭐⭐⭐⭐⭐
- **Glass Iris**: 6-color palette with CSS variables
- Custom font families: Plus Jakarta Sans (display), Inter (body), JetBrains Mono (code)
- Fluid typography with `clamp()` and extensive `fontSize` scale
- Glass surfaces, shimmer buttons, spotlight cards, ambient glows
- Dark-first with proper theme tokens
- Custom scrollbars, focus-visible styles, reduced-motion support

### 2.4 Public API Integration ⭐⭐⭐⭐
- 5 real job APIs: RemoteOK, Arbeitnow, Remotive, DEV.to, Hacker News
- Unified `PublicJobsFetchResult` with per-source latency/errors
- Industry pulse from DEV.to articles with topic classification
- Career roadmaps (4 tracks) with India compensation bands
- Skill demand computation from indexed jobs

### 2.5 Server/Client Architecture ⭐⭐⭐⭐
- Server components for data fetching (SEO, performance)
- `generateStaticParams` for job detail pages (static generation)
- Client components only for interactivity
- Proper `dynamic = 'force-dynamic'` for API routes
- Cache-Control headers with stale-while-revalidate

### 2.6 Feature Completeness ⭐⭐⭐⭐
- Job browsing with filters, sort, view modes
- Job detail with skill matching, application tracker, related jobs
- Curated collections (13) with tabbed browsing
- Industry pulse + career growth + public APIs dashboard
- Pipeline visualization with metrics breakdown
- Mobile drawers, responsive design

---

## 3. Critical Gaps & Risks

### 3.1 No Persistence Layer 🔴 **CRITICAL**
| Issue | Impact | Risk Level |
|-------|--------|------------|
| All data in memory / mock files | No durability, no scaling | Critical |
| localStorage only for user data | Lost on clear, no sync, 5MB limit | Critical |
| No database schema | Cannot persist jobs, users, applications | Critical |
| No migration strategy | Technical debt accumulating | High |

### 3.2 No Authentication 🔴 **CRITICAL**
| Issue | Impact | Risk Level |
|-------|--------|------------|
| Sign-in page is UI only | No real auth, no protected routes | Critical |
| Application tracker tied to localStorage | No multi-device, no backup | Critical |
| No user identity | Cannot personalize, no ownership | High |
| No OAuth providers configured | Google sign-in is mock | High |

### 3.3 No Testing Infrastructure 🔴 **CRITICAL**
| Missing | Impact |
|---------|--------|
| Unit tests (Vitest/Jest) | Pipeline logic untested |
| Integration tests | API routes untested |
| E2E tests (Playwright) | Critical flows untested |
| Component tests (React Testing Library) | UI regression risk |
| CI/CD pipeline | No automated quality gates |

### 3.4 Performance Concerns 🟡 **HIGH**
| Issue | Current State | Target |
|-------|---------------|--------|
| Bundle size | Unknown (no analysis) | < 200KB gzipped |
| Image optimization | Basic `next.config.ts` remote patterns | AVIF/WebP, responsive |
| Pipeline runs on every home page load | Server-side, no caching | ISR / cached results |
| No code splitting audit | All components loaded | Route-based + dynamic imports |
| Font loading | Google Fonts, no `preload` | Self-hosted, preload critical |

### 3.5 Scalability Blockers 🟡 **HIGH**
| Blocker | Description |
|---------|-------------|
| In-memory pipeline | Cannot handle >10K jobs, no horizontal scaling |
| No background jobs | Pipeline blocks request thread |
| No search indexing | Client-side filter only, O(n) |
| No rate limiting | Public APIs vulnerable to abuse |
| No monitoring | No observability, no alerting |

### 3.6 Accessibility Gaps 🟡 **MEDIUM**
- Custom checkbox (`custom-checkbox` class) — verify WCAG compliance
- Complex motion animations — need `prefers-reduced-motion` guards
- Color contrast on glass surfaces — verify 4.5:1 minimum
- Focus management in mobile drawer — test trap focus
- ARIA labels on icon-only buttons — audit coverage

---

## 4. Performance Optimization Opportunities

### 4.1 Bundle Optimization
```bash
# Run these to establish baseline
npm run build
npx @next/bundle-analyzer
```

**Quick Wins:**
- Dynamic import heavy components: `JobDetailDrawer`, `SkillMatcher`, `ApplicationTracker`, `PipelineView`
- Tree-shake GSAP: import only used plugins (`gsap/ScrollTrigger` etc.)
- Replace `lucide-react` with tree-shaken imports (already good)
- Audit `motion/react` vs `framer-motion` — use `motion` (lighter)

### 4.2 Caching Strategy
| Layer | Current | Recommended |
|-------|---------|-------------|
| Pipeline result | None (runs per request) | `unstable_cache` with 5-15 min TTL |
| Public API responses | 5 min (Cache-Control) | Redis + SWR (1-5 min) |
| Job detail pages | Static params (build time) | ISR with `revalidate: 3600` |
| Industry pulse | 5 min (Cache-Control) | ISR + background refresh |

### 4.3 Image Optimization
- Configure `next.config.ts` with `formats: ['image/avif', 'image/webp']`
- Add `sizes` prop to all `Image` components
- Use `placeholder="blur"` with `blurDataURL` for job cards
- Self-host company logos (currently external Unsplash)

### 4.4 Font Optimization
```ts
// next.config.ts or layout.tsx
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-plus-jakarta' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono' });
```
- Preload critical fonts in `<head>`
- Subset fonts (latin only)
- Use CSS variables for font families (already in tailwind.config.ts)

---

## 5. Scalability Roadmap — Phased Implementation

### Phase 0: Foundation (Weeks 1-2) 🔴 **BLOCKER**
*Must complete before any feature work*

| Task | Effort | Dependencies |
|------|--------|--------------|
| **Add Database (PostgreSQL + Prisma/Drizzle)** | 3 days | Schema design |
| **Design Database Schema** | 2 days | See Section 5.1 |
| **Implement Auth (NextAuth v5 / Clerk / Supabase Auth)** | 3 days | Provider selection |
| **Set up Testing Infrastructure** | 2 days | Vitest + Playwright |
| **CI/CD Pipeline (GitHub Actions)** | 1 day | Lint, typecheck, test, build |
| **Environment Configuration** | 0.5 day | `.env.example`, secrets management |

**Deliverable:** Green CI, working auth, persisted data, test suite running.

---

### Phase 1: Data Layer & Persistence (Weeks 3-4) 🟡 **HIGH**

#### 5.1 Database Schema (PostgreSQL)

```sql
-- Core tables
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    avatar_url TEXT,
    provider VARCHAR(50), -- 'google', 'github', 'email'
    provider_account_id VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    company VARCHAR(255) NOT NULL,
    company_logo TEXT,
    company_type company_type_enum,
    location VARCHAR(255),
    work_mode work_mode_enum,
    experience_min INTEGER,
    experience_max INTEGER,
    specialization specialization_enum,
    salary_min INTEGER, -- in INR lakhs * 100
    salary_max INTEGER,
    salary_currency VARCHAR(3) DEFAULT 'INR',
    salary_period salary_period_enum,
    description TEXT,
    requirements TEXT[],
    benefits TEXT[],
    tech_stack TEXT[],
    apply_url TEXT NOT NULL,
    source_board VARCHAR(100),
    source_url TEXT,
    posted_at TIMESTAMPTZ,
    fetched_at TIMESTAMPTZ DEFAULT NOW(),
    freshness_score DECIMAL(3,2),
    ghost_risk ghost_risk_enum,
    is_active BOOLEAN DEFAULT true,
    search_vector tsvector GENERATED ALWAYS AS (
        to_tsvector('english', title || ' ' || company || ' ' || coalesce(description, '') || ' ' || array_to_string(tech_stack, ' '))
    ) STORED,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_jobs_search ON jobs USING GIN (search_vector);
CREATE INDEX idx_jobs_specialization ON jobs (specialization);
CREATE INDEX idx_jobs_work_mode ON jobs (work_mode);
CREATE INDEX idx_jobs_location ON jobs (location);
CREATE INDEX idx_jobs_posted_at ON jobs (posted_at DESC);
CREATE INDEX idx_jobs_freshness ON jobs (freshness_score DESC);

CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    status application_status_enum DEFAULT 'interested',
    current_stage VARCHAR(100),
    applied_at TIMESTAMPTZ,
    notes TEXT,
    resume_url TEXT,
    cover_letter TEXT,
    interview_dates TIMESTAMPTZ[],
    offer_details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, job_id)
);

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    headline VARCHAR(255),
    bio TEXT,
    skills TEXT[],
    experience_years INTEGER,
    current_role VARCHAR(255),
    preferred_locations TEXT[],
    preferred_work_modes work_mode_enum[],
    salary_expectation_min INTEGER,
    salary_expectation_max INTEGER,
    resume_url TEXT,
    portfolio_url TEXT,
    linkedin_url TEXT,
    github_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    color VARCHAR(7), -- hex
    job_ids UUID[],
    is_curated BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pipeline tracking
CREATE TABLE pipeline_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    status VARCHAR(50), -- 'running', 'completed', 'failed'
    jobs_ingested INTEGER,
    jobs_normalized INTEGER,
    jobs_enriched INTEGER,
    jobs_deduplicated INTEGER,
    jobs_final INTEGER,
    stage_timings JSONB,
    error_message TEXT,
    triggered_by VARCHAR(50) -- 'manual', 'cron', 'api'
);
```

#### 5.2 Migration Strategy
| Step | Action |
|------|--------|
| 1 | Add Prisma/Drizzle schema matching above |
| 2 | Write seed script from `mock-data.ts` |
| 3 | Create ingestion service that writes to DB |
| 4 | Add background job (cron/queue) for pipeline |
| 5 | Migrate API routes to query DB |
| 6 | Add full-text search with pgvector or Meilisearch |

---

### Phase 2: Background Jobs & Search (Weeks 5-6) 🟡 **HIGH**

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Job Queue** | BullMQ + Redis / Inngest / Trigger.dev | Pipeline runs, API sync, notifications |
| **Scheduled Jobs** | Cron (Vercel Cron / pg_cron) | Daily pipeline, weekly industry pulse |
| **Search Index** | Meilisearch / Typesense / pgvector | Full-text, faceted, typo-tolerant search |
| **Real-time** | Supabase Realtime / Pusher | Live application updates, new job alerts |

**Architecture:**
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Cron/Queue │────▶│  Ingestion  │────▶│  PostgreSQL │
│  Trigger    │     │  Worker     │     │  (Primary)  │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                               │
                    ┌─────────────┐     ┌──────▼──────┐
                    │  Search     │◀────│  CDC /      │
                    │  Index      │     │  Webhook    │
                    │ (Meilisearch)    │             │
                    └─────────────┘     └─────────────┘
```

---

### Phase 3: Auth & Personalization (Weeks 7-8) 🟡 **HIGH**

| Feature | Implementation |
|---------|----------------|
| **OAuth Providers** | Google, GitHub, LinkedIn via NextAuth v5 |
| **Session Management** | JWT in httpOnly cookie, refresh rotation |
| **Protected Routes** | Middleware for `/tracker`, `/applications`, `/profile` |
| **User Profile** | Onboarding flow, skills import (LinkedIn/GitHub) |
| **Application Sync** | Migrate localStorage → DB, multi-device support |
| **Email Notifications** | Resend/SendGrid for application updates, new matches |

---

### Phase 4: Advanced Features (Weeks 9-12) 🟢 **MEDIUM**

| Feature | Description | Effort |
|---------|-------------|--------|
| **Smart Job Alerts** | Daily/weekly digest based on profile + search | 1 week |
| **Skill Gap Analysis** | Compare user skills vs market demand per role | 1 week |
| **Company Profiles** | Glassdoor-style reviews, salary bands, culture | 2 weeks |
| **ATS Integration** | Greenhouse, Lever, Workday apply redirect tracking | 2 weeks |
| **Referral Network** | User-to-user referrals, bonus tracking | 2 weeks |
| **Admin Dashboard** | Pipeline monitoring, job moderation, analytics | 1 week |

---

### Phase 5: Scale & Platform (Weeks 13+) 🔵 **LONG-TERM**

| Initiative | Description |
|------------|-------------|
| **Multi-region Deployment** | Edge functions, CDN for global latency |
| **GraphQL API** | Unified schema for web, mobile, partners |
| **Mobile App** | React Native / Expo with shared types |
| **Partner API** | White-label job board for communities |
| **AI Features** | Resume optimization, interview prep, cover letter gen |
| **Marketplace** | Freelance gigs, contract roles, mentorship matching |

---

## 6. Implementation Priority Matrix

```
IMPACT
  ▲
  │    PHASE 0          PHASE 1           PHASE 2
  │  ┌─────────┐      ┌─────────┐       ┌─────────┐
  │  │ Database│      │ Search  │       │ Background│
  │  │  Auth   │      │ Index   │       │  Jobs     │
  │  │ Testing │      │ Queue   │       │  Queue    │
  │  └─────────┘      └─────────┘       └─────────┘
  │
  │    PHASE 3          PHASE 4           PHASE 5
  │  ┌─────────┐      ┌─────────┐       ┌─────────┐
  │  │  Auth   │      │ Alerts  │       │ Multi-  │
  │  │ Profile │      │ Skill   │       │ region  │
  │  │ Sync    │      │ Gap     │       │ GraphQL │
  │  └─────────┘      └─────────┘       └─────────┘
  │
  └──────────────────────────────────────────────────▶ EFFORT
       LOW              MEDIUM              HIGH
```

---

## 7. Code Quality Improvements (Parallel Track)

### 7.1 Immediate Refactors
| File | Issue | Fix |
|------|-------|-----|
| `ingestion.ts` | 500+ lines, multiple responsibilities | Split into `ingest.ts`, `normalize.ts`, `enrich.ts`, `deduplicate.ts`, `freshness.ts`, `pipeline.ts` |
| `mock-data.ts` | 200 jobs inline, hard to maintain | Move to JSON/CSV seeds, load at build |
| `public-apis.ts` | API logic mixed with types | Separate `types/public-api.ts`, `services/*.ts` |
| `JobDetailPageClient.tsx` | 300+ lines | Extract sidebar tabs into separate components |
| `IndustryPageClient.tsx` | 440 lines, 3 tabs | Split into `PulseTab`, `GrowthTab`, `ApisTab` |

### 7.2 Type Safety Hardening
- Enable `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` in `tsconfig.json`
- Add Zod schemas for all API responses (already started in `public-apis.ts`)
- Replace `any` types (search for `any` in codebase)
- Add branded types for IDs: `type JobId = string & { __brand: 'JobId' }`

### 7.3 Error Handling
- Add error boundaries for each major section
- Implement structured logging (Pino/Winston)
- Add Sentry for error tracking
- Graceful degradation for failed API calls (already partial in `public-apis.ts`)

---

## 8. Validation & Acceptance Criteria

### Phase 0 Definition of Done
- [ ] `npm run build` passes with zero TypeScript errors
- [ ] `npm run test` passes (unit + integration)
- [ ] `npm run test:e2e` passes (critical paths)
- [ ] CI pipeline green on main branch
- [ ] Database migrations run cleanly
- [ ] Auth flow works: sign in → protected route → sign out
- [ ] localStorage data migrated to DB

### Performance Budgets (Enforce in CI)
| Metric | Budget | Tool |
|--------|--------|------|
| First Contentful Paint | < 1.5s | Lighthouse CI |
| Largest Contentful Paint | < 2.5s | Lighthouse CI |
| Total Blocking Time | < 200ms | Lighthouse CI |
| Cumulative Layout Shift | < 0.1 | Lighthouse CI |
| JS Bundle (gzipped) | < 200KB | @next/bundle-analyzer |
| API Response (p95) | < 500ms | Custom monitoring |

---

## 9. Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Database migration complexity | Medium | High | Stage migration: read from DB, write to both, switch read, remove dual-write |
| Auth provider lock-in | Low | Medium | Use NextAuth v5 adapter pattern, abstract behind `AuthService` interface |
| Search index sync lag | Medium | Medium | Change data capture (CDC) via pgoutput + logical replication |
| Public API rate limits | High | Medium | Implement token bucket per source, exponential backoff, circuit breaker |
| Bundle size regression | Medium | Medium | CI check with `next-bundle-analyzer`, fail if > threshold |
| Motion performance on low-end | Medium | Low | `prefers-reduced-motion` guards, simplify animations, GPU layers |

---

## 10. Recommended Next Steps

### Immediate (This Week)
1. **Run bundle analysis** — establish baseline metrics
2. **Choose database** — PostgreSQL (Neon/Supabase/PlanetScale) + Prisma or Drizzle
3. **Choose auth** — NextAuth v5 (self-hosted) or Clerk (managed)
4. **Set up testing** — Vitest + React Testing Library + Playwright
5. **Create `.env.example`** — document all required secrets

### Week 2
1. Implement database schema + migrations
2. Seed with mock data
3. Build ingestion worker (background job)
4. Migrate home page to query DB
5. Add auth middleware + protected routes

### Week 3-4
1. Implement search (Meilisearch)
2. Add job queue (BullMQ/Inngest)
3. Schedule daily pipeline run
4. Migrate application tracker to DB
5. Build user profile + onboarding

---

## Appendix: File Reference Map

| Area | Key Files |
|------|-----------|
| **Pipeline Core** | `src/lib/jobs/ingestion.ts`, `src/lib/jobs/mock-data.ts`, `src/lib/jobs/public-apis.ts` |
| **Types** | `src/types/job.ts` |
| **Server Pages** | `src/app/page.tsx`, `src/app/jobs/[slug]/page.tsx`, `src/app/industry/page.tsx` |
| **Client Pages** | `src/app/collections/CollectionsPageClient.tsx`, `src/app/pipeline/PipelinePageClient.tsx`, `src/app/tracker/TrackerPageClient.tsx` |
| **Job Components** | `src/components/jobs/JobCard.tsx`, `src/components/jobs/JobList.tsx`, `src/components/jobs/JobDetailDrawer.tsx`, `src/components/jobs/SkillMatcher.tsx`, `src/components/jobs/ApplicationTracker.tsx`, `src/components/jobs/PipelineView.tsx` |
| **UI Primitives** | `src/components/ui/ShineEffects.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Card.tsx`, `src/components/ui/Tabs.tsx` |
| **Layout** | `src/components/layout/Header.tsx`, `src/components/layout/Footer.tsx` |
| **API Routes** | `src/app/api/public-jobs/route.ts`, `src/app/api/industry-growth/route.ts` |
| **Config** | `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `globals.css` |
| **Utils** | `src/lib/utils.ts` |

---

*This review is a living document. Update as phases complete and architecture evolves.*