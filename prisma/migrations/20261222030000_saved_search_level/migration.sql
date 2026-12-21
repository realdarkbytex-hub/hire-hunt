-- Job alerts: persist the experience level so dedupe/delete work server-side.
-- Idempotent, matching the baseline migration style.
ALTER TABLE "saved_searches" ADD COLUMN IF NOT EXISTS "level" TEXT;
