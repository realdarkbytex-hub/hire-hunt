-- Phase 2: real-jobs ingestion. Existing rows are the sample catalog, hence isSample default true.
ALTER TABLE "jobs" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'sample';
ALTER TABLE "jobs" ADD COLUMN "externalId" TEXT;
ALTER TABLE "jobs" ADD COLUMN "sourceUrl" TEXT;
ALTER TABLE "jobs" ADD COLUMN "fingerprint" TEXT;
ALTER TABLE "jobs" ADD COLUMN "category" TEXT;
ALTER TABLE "jobs" ADD COLUMN "salaryPredicted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "jobs" ADD COLUMN "salaryPeriod" TEXT;
ALTER TABLE "jobs" ADD COLUMN "isSnippet" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "jobs" ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "jobs" ADD COLUMN "missedRuns" INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX "jobs_source_externalId_key" ON "jobs"("source", "externalId");
CREATE INDEX "jobs_fingerprint_idx" ON "jobs"("fingerprint");
CREATE INDEX "jobs_isSample_status_idx" ON "jobs"("isSample", "status");
CREATE INDEX "jobs_category_idx" ON "jobs"("category");
CREATE TABLE "ingestion_runs" (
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
CREATE INDEX "ingestion_runs_source_startedAt_idx" ON "ingestion_runs"("source", "startedAt" DESC);
CREATE TABLE "news_items" (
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
CREATE UNIQUE INDEX "news_items_url_key" ON "news_items"("url");
CREATE INDEX "news_items_publishedAt_idx" ON "news_items"("publishedAt" DESC);
