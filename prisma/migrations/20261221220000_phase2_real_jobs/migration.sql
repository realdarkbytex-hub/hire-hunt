-- HireHunt baseline + Phase 2 real-jobs ingestion (idempotent).
-- The repo shipped with no baseline migration and the Neon database had no
-- tables at all (production served the static sample fallback), so the first
-- version of this migration failed with P3018: relation "jobs" does not exist.
-- This rewrite creates every schema table/enum/index/FK IF NOT EXISTS, then
-- adds the Phase 2 jobs columns IF NOT EXISTS, so it is safe on an empty DB,
-- on a pre-Phase-2 DB, and when re-run. Generated from:
--   prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script
-- then transformed for idempotency (duplicate_object guards for enums/FKs).

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
DO $$ BEGIN CREATE TYPE "WorkMode" AS ENUM ('remote', 'hybrid', 'onsite'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "ExperienceLevel" AS ENUM ('internship', 'fresher', 'junior'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "Specialization" AS ENUM ('frontend', 'backend', 'fullstack', 'data-ai', 'qa-testing', 'devops-cloud', 'ui-ux-design'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "FreshnessTag" AS ENUM ('24h', '3d', '7d', '30d', 'older'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "GhostRiskLevel" AS ENUM ('verified', 'likely', 'stale'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "ApplicationStatus" AS ENUM ('saved', 'applied', 'interview', 'offer', 'rejected'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "CompanyType" AS ENUM ('product', 'service', 'startup', 'enterprise'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "CollectionType" AS ENUM ('region', 'tech-stack', 'role-track'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateEnum
DO $$ BEGIN CREATE TYPE "JobListingStatus" AS ENUM ('open', 'filled', 'closed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "passwordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "sessions" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "verification_tokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "jobs" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "companyType" "CompanyType" NOT NULL,
    "location" TEXT NOT NULL,
    "workMode" "WorkMode" NOT NULL,
    "experienceLevel" "ExperienceLevel" NOT NULL,
    "specialization" "Specialization"[],
    "techStack" TEXT[],
    "postedAt" TIMESTAMP(3) NOT NULL,
    "freshnessTag" "FreshnessTag" NOT NULL,
    "ghostRiskScore" INTEGER NOT NULL,
    "ghostRiskLevel" "GhostRiskLevel" NOT NULL,
    "sourceBoard" TEXT NOT NULL,
    "applyUrl" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "requirements" TEXT[],
    "highlights" TEXT[],
    "salaryMin" INTEGER,
    "salaryMax" INTEGER,
    "salaryCurrency" TEXT NOT NULL DEFAULT 'INR',
    "isRemoteIndia" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'sample',
    "externalId" TEXT,
    "sourceUrl" TEXT,
    "fingerprint" TEXT,
    "category" TEXT,
    "salaryPredicted" BOOLEAN NOT NULL DEFAULT false,
    "salaryPeriod" TEXT,
    "isSnippet" BOOLEAN NOT NULL DEFAULT false,
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "missedRuns" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "status" "JobListingStatus" NOT NULL DEFAULT 'open',
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fulfilledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "applications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "jobRefId" TEXT,
    "jobSlug" TEXT NOT NULL,
    "jobTitle" TEXT,
    "company" TEXT,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'saved',
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "interviewDates" TEXT[],
    "offerDetails" TEXT,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "user_profiles" (
    "userId" TEXT NOT NULL,
    "headline" TEXT,
    "bio" TEXT,
    "skills" TEXT[],
    "projects" JSONB,
    "experience" TEXT,
    "preferredLocations" TEXT[],
    "preferredWorkModes" "WorkMode"[],
    "resumeUrl" TEXT,
    "portfolioUrl" TEXT,
    "linkedinUrl" TEXT,
    "githubUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "collections" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "type" "CollectionType" NOT NULL,
    "jobCount" INTEGER NOT NULL DEFAULT 0,
    "filters" JSONB NOT NULL,
    "isCurated" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "pipeline_runs" (
    "id" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "jobsIngested" INTEGER NOT NULL DEFAULT 0,
    "jobsNormalized" INTEGER NOT NULL DEFAULT 0,
    "jobsEnriched" INTEGER NOT NULL DEFAULT 0,
    "jobsDeduplicated" INTEGER NOT NULL DEFAULT 0,
    "jobsFinal" INTEGER NOT NULL DEFAULT 0,
    "stageTimings" JSONB,
    "errorMessage" TEXT,
    "triggeredBy" TEXT NOT NULL DEFAULT 'manual',

    CONSTRAINT "pipeline_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "saved_searches" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "query" TEXT,
    "category" TEXT,
    "company" TEXT,
    "location" TEXT,
    "jobSlug" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ingestion_runs" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'running',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "fetched" INTEGER NOT NULL DEFAULT 0,
    "inserted" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "expired" INTEGER NOT NULL DEFAULT 0,
    "deduped" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,

    CONSTRAINT "ingestion_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "news_items" (
    "id" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "url" TEXT NOT NULL,
    "category" TEXT,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_items_pkey" PRIMARY KEY ("id")
);

-- Phase 2 columns for a pre-existing jobs table (no-op on fresh baseline above).
-- Existing rows are the sample catalog, hence isSample default true.
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'sample';
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "externalId" TEXT;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "sourceUrl" TEXT;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "fingerprint" TEXT;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "category" TEXT;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "salaryPredicted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "salaryPeriod" TEXT;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "isSnippet" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "isSample" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "missedRuns" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "accounts_provider_providerAccountId_key" ON "accounts"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_sessionToken_key" ON "sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "verification_tokens_token_key" ON "verification_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "jobs_slug_key" ON "jobs"("slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_workMode_idx" ON "jobs"("workMode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_experienceLevel_idx" ON "jobs"("experienceLevel");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_location_idx" ON "jobs"("location");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_postedAt_idx" ON "jobs"("postedAt" DESC);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_ghostRiskLevel_idx" ON "jobs"("ghostRiskLevel");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_status_idx" ON "jobs"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_fingerprint_idx" ON "jobs"("fingerprint");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_isSample_status_idx" ON "jobs"("isSample", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "jobs_category_idx" ON "jobs"("category");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "jobs_source_externalId_key" ON "jobs"("source", "externalId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "applications_userId_status_idx" ON "applications"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "applications_userId_jobId_key" ON "applications"("userId", "jobId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "saved_searches_userId_idx" ON "saved_searches"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ingestion_runs_source_startedAt_idx" ON "ingestion_runs"("source", "startedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "news_items_url_key" ON "news_items"("url");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "news_items_publishedAt_idx" ON "news_items"("publishedAt" DESC);

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "applications" ADD CONSTRAINT "applications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "applications" ADD CONSTRAINT "applications_jobRefId_fkey" FOREIGN KEY ("jobRefId") REFERENCES "jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

