# Plan: Phase 0 — PostgreSQL with Prisma ORM Setup

**Source Request**: Phase 0 implementation — Setup PostgreSQL with Prisma ORM, database schema for Users/Jobs/Applications, seed script
**Complexity**: Medium
**Estimated Effort**: 2-3 days

---

## Summary

Initialize PostgreSQL database with Prisma ORM, create schema aligned with existing TypeScript types (`src/types/job.ts`), configure Prisma Client for Next.js App Router, and create a seed script that loads the existing 200 mock jobs plus test users/applications to verify the connection.

---

## Patterns to Mirror

| Category | Source | Pattern |
|----------|--------|---------|
| **Naming** | `src/lib/jobs/mock-data.ts:247` | `generateMockJobs()` — factory function for test data |
| **Naming** | `src/types/job.ts:20` | `Job` interface — PascalCase for types, camelCase for fields |
| **Naming** | `src/types/job.ts:6` | Enum-like union types — `'remote' \| 'hybrid' \| 'onsite'` |
| **Error Handling** | `src/lib/jobs/public-apis.ts:44` | Try/catch with structured error objects, `ok: boolean` pattern |
| **Data Access** | `src/app/page.tsx:15` | Server component runs pipeline, passes to client |
| **Data Access** | `src/app/api/public-jobs/route.ts` | Dynamic API route with `Cache-Control` headers |
| **Types** | `src/types/job.ts` | Comprehensive discriminated unions, optional fields with `?` |

---

## Files to Change

| File | Action | Why |
|------|--------|-----|
| `package.json` | UPDATE | Add `prisma`, `@prisma/client`, `dotenv-cli` dependencies |
| `prisma/schema.prisma` | CREATE | Database schema definition (Users, Jobs, Applications, Collections, PipelineRuns) |
| `.env.example` | CREATE | Document required environment variables |
| `.env` | CREATE | Local development database URL (gitignored) |
| `src/lib/db.ts` | CREATE | Prisma Client singleton for Next.js (prevents hot-reload issues) |
| `prisma/seed.ts` | CREATE | Seed script with mock jobs, test users, applications |
| `tsconfig.json` | UPDATE | Add `@/*` path alias for `prisma` if needed |
| `next.config.ts` | UPDATE | Ensure Prisma works with Turbopack (if applicable) |
| `package.json` | UPDATE | Add `db:generate`, `db:push`, `db:seed`, `db:studio` scripts |

---

## Tasks

### Task 1: Install Prisma Dependencies
- **Action**: Add `prisma` (dev), `@prisma/client` (prod), `dotenv-cli` (dev) to package.json
- **Mirror**: Follow existing dependency patterns in package.json (exact versions, grouped deps/devDeps)
- **Validate**: `npm install` completes without errors

### Task 2: Create Prisma Schema (`prisma/schema.prisma`)
- **Action**: Define models matching TypeScript types:
  - `User` — id, email, name, avatarUrl, provider, providerAccountId, createdAt, updatedAt, profile (relation), applications (relation)
  - `Job` — all fields from `Job` interface + `searchVector` for full-text, indexes on specialization, workMode, location, postedAt, freshnessScore
  - `Application` — id, userId, jobId, status, currentStage, appliedAt, notes, interviewDates, offerDetails, createdAt, updatedAt (unique constraint on userId+jobId)
  - `UserProfile` — userId (1:1), headline, bio, skills[], experienceYears, currentRole, preferredLocations[], preferredWorkModes[], salaryExpectationMin/Max, resumeUrl, portfolioUrl, linkedinUrl, githubUrl
  - `Collection` — id, slug, name, description, icon, color, jobIds[], isCurated, createdAt, updatedAt
  - `PipelineRun` — id, startedAt, completedAt, status, jobsIngested/Normalized/Enriched/Deduplicated/Final, stageTimings (Json), errorMessage, triggeredBy
- **Mirror**: Use Prisma enums for `WorkMode`, `ExperienceLevel`, `Specialization`, `FreshnessTag`, `GhostRiskLevel`, `ApplicationStatus`, `CompanyType`, `SalaryPeriod` matching TS unions exactly
- **Validate**: `npx prisma validate` passes

### Task 3: Configure Environment Files
- **Action**: Create `.env.example` with `DATABASE_URL="postgresql://user:pass@localhost:5432/hirehunt?schema=public"` and `.env` (gitignored) for local dev
- **Mirror**: Next.js convention for environment variables
- **Validate**: `.env` loads correctly, `DATABASE_URL` accessible

### Task 4: Create Prisma Client Singleton (`src/lib/db.ts`)
- **Action**: Export `prisma` instance with globalThis caching for Next.js hot reload
- **Mirror**: Pattern from Next.js docs / common Prisma + Next.js pattern
- **Validate**: Import works in server components and API routes

### Task 5: Create Seed Script (`prisma/seed.ts`)
- **Action**: 
  1. Import `MOCK_JOBS` from `src/lib/jobs/mock-data.ts`
  2. Create 2-3 test users (with hashed passwords via bcrypt)
  3. Insert all 200 jobs with proper enum mappings
  4. Create sample applications linking users to jobs
  5. Create user profiles for test users
  6. Create curated collections from `getCollections()`
  7. Log summary counts
- **Mirror**: `src/lib/jobs/mock-data.ts:247` factory pattern, `src/types/job.ts` enum values
- **Validate**: `npx prisma db seed` completes, `npx prisma studio` shows data

### Task 6: Add NPM Scripts
- **Action**: Add to package.json:
  - `db:generate`: `prisma generate`
  - `db:push`: `prisma db push`
  - `db:migrate`: `prisma migrate dev`
  - `db:seed`: `tsx prisma/seed.ts` (or `prisma db seed`)
  - `db:studio`: `prisma studio`
  - `db:reset`: `prisma migrate reset --force && npm run db:seed`
- **Mirror**: Existing scripts format in package.json
- **Validate**: Each script runs without error

### Task 7: Verify Integration
- **Action**: Create test API route `/api/test-db` that queries Job count and returns JSON
- **Mirror**: `src/app/api/public-jobs/route.ts` pattern
- **Validate**: `curl localhost:3000/api/test-db` returns `{ count: 200 }`

---

## Validation Commands

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma Client
npm run db:generate

# 3. Push schema to database (requires running PostgreSQL)
npm run db:push

# 4. Seed database
npm run db:seed

# 5. Verify via Prisma Studio
npm run db:studio

# 6. Run dev server and test API
npm run dev
# In another terminal:
curl http://localhost:3000/api/test-db

# 7. Type check
npm run type-check

# 8. Build
npm run build
```

---

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| **PostgreSQL not running locally** | High | Provide Docker Compose file for local DB; document Neon/Supabase cloud alternative |
| **Enum mismatch between TS and Prisma** | Medium | Single source of truth: define enums in Prisma, generate TS types from Prisma (or manually sync) |
| **Next.js 15 + Prisma hot reload issues** | Medium | Use singleton pattern in `src/lib/db.ts` with `globalThis` caching |
| **Seed script fails on unique constraints** | Low | Use `upsert` or `createMany(skipDuplicates: true)` for idempotent seeds |
| **Turbopack incompatibility** | Low | Test with `next dev --turbopack`; fallback to webpack if needed |
| **Large mock data insert timeout** | Low | Batch inserts in chunks of 50; increase Prisma transaction timeout |

---

## Acceptance Criteria

- [ ] `npm install` succeeds with Prisma dependencies
- [ ] `prisma/schema.prisma` validates and matches all TypeScript types from `src/types/job.ts`
- [ ] `npm run db:generate` produces Prisma Client without errors
- [ ] `npm run db:push` creates all tables in PostgreSQL
- [ ] `npm run db:seed` inserts 200 jobs, 3 users, 5+ applications, 13 collections
- [ ] `npm run db:studio` shows all data correctly
- [ ] Test API route returns correct job count
- [ ] `npm run type-check` passes (zero TS errors)
- [ ] `npm run build` passes
- [ ] No hardcoded credentials in repo (`.env` gitignored, `.env.example` documented)

---

## Notes for Implementation

1. **Enum Alignment**: Prisma enums must exactly match TS union values:
   ```prisma
   enum WorkMode { remote hybrid onsite }
   enum ExperienceLevel { internship fresher junior }
   enum Specialization { frontend backend fullstack data_ai qa_testing devops_cloud ui_ux_design }
   ```

2. **Array Fields**: Prisma uses `String[]` for `techStack`, `specialization`, `requirements`, `highlights`, `preferredLocations`, `preferredWorkModes`, `skills`, `jobIds`

3. **Json Fields**: `stageTimings` (PipelineRun), `interviewDates` (Application), `offerDetails` (Application) → `Json`

4. **Full-Text Search**: Add `searchVector` as `Unsupported("tsvector")` with `@@index([searchVector], type: Gin)` for PostgreSQL GIN index

5. **Relation Names**: Use clear relation names: `User.applications`, `Application.user`, `Application.job`, `Job.applications`

6. **Seed Idempotency**: Use `upsert` with unique fields (email for User, slug for Job, userId+jobId for Application) so re-running seed is safe