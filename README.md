# HireHunt

**Fresher-first jobs in India, every profession. Not just tech.**

Live: **https://gethirehunt.dev**

HireHunt is a job aggregator for India covering sales, healthcare, finance, HR, support, operations, design, engineering and more — with real openings refreshed daily, salary and location up front, and freshers first.

![HireHunt](public/og-image.svg)

## Features

- **880+ real roles** from company career pages (ATS boards) and legitimate job APIs (Adzuna, Jobicy, Himalayas), refreshed daily by cron. No reposts, no ghost jobs.
- **AI Fit Score** — see what matches your skills and what is missing, per job.
- **Ask in plain words** — "Fresher sales jobs in Bengaluru" returns real listings, ranked with Hinglish explanations (NVIDIA AI, server-side, with keyword fallback).
- **ATS-friendly resume builder** — templates, live A4 preview, PDF export, keyword match against a real job or pasted JD, AI bullet improver that does not invent facts.
- **Application tracker** — Saved → Applied → Interview pipeline.
- **Job alerts, company pages, salary explorer** — disclosed salaries only for medians; estimates are labelled.
- **Sign-in gate** — browsing is free; Apply, Save, AI, Resume, Tracker, Alerts and Dashboard require sign-in (Google or email), returning to the same page after.
- **Liquid glass name-pill navigation**, Midnight Emerald dark/light themes, wide 1536px layout, mobile bottom nav, PWA installable.
- **Trust first** — estimated salaries labelled, sample data excluded from schema, and a standing line: never pay anyone for an offer letter.

## Tech

- Next.js (App Router) + TypeScript + Tailwind CSS
- Prisma + Neon Postgres
- Auth.js (Google + credentials)
- NVIDIA AI (server-side) with honest fallback badges
- Vercel hosting + daily ingestion cron
- Vitest + Playwright, ESLint

## Development

```bash
npm install
cp .env.example .env   # fill DATABASE_URL, AUTH_SECRET, provider keys
npx prisma migrate deploy
npm run dev
```

Environment variables are read from the host (Vercel Production/Preview). Never commit secrets.

## Data honesty

- Jobs come from company career pages and legitimate APIs only. No scraping of Naukri, LinkedIn, Indeed or Internshala.
- Predicted/estimated salaries are labelled as estimates.
- Counts on the site are live catalog counts, not marketing numbers.

## License

HireHunt is free and open-source software licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See the [LICENSE](LICENSE) file for details.

Copyright (C) 2026 Naitik Kashyap. The HireHunt name, logo and the gethirehunt.dev service are not covered by this license.
