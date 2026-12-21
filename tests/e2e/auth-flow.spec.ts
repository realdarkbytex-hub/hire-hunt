import { test, expect } from '@playwright/test';

test.describe('Phase 0 Auth & Database Flow', () => {
  test('redirects unauthenticated /profile to /sign-in, signs in with demo user, accesses /profile, and signs out', async ({
    page,
  }) => {
    // 1. Protected route redirects to /sign-in when logged out
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/sign-in/);

    // 2. Sign in with seeded demo user
    await page.getByLabel('Email Address', { exact: true }).fill('demo@hirehunt.dev');
    await page.getByLabel('Password', { exact: true }).fill('HireHuntDemo123!');
    await page.getByRole('main').getByRole('button', { name: 'Sign In', exact: true }).click();

    // 3. Should land on /profile (callbackUrl) and display database-backed counts
    await expect(page).toHaveURL(/\/profile/);
    await expect(page.getByRole('heading', { name: 'Your Workspace' })).toBeVisible();
    await expect(page.getByText('demo@hirehunt.dev')).toBeVisible();
    await expect(page.getByText(/tracked applications in PostgreSQL/i)).toBeVisible();

    // 4. Sign out and verify /profile is protected again
    await page.getByRole('main').getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/profile');
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test('migrates localStorage applications into PostgreSQL upon sign-in', async ({ page }) => {
    // 1. Visit /tracker as guest and seed localStorage
    await page.goto('/tracker');
    await page.evaluate(() => {
      window.localStorage.setItem(
        'hire-hunt-applications',
        JSON.stringify([
          {
            id: 'local-e2e-1',
            jobId: 'job-e2e-sync-1',
            jobSlug: 'e2e-sync-role',
            status: 'applied',
            appliedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            notes: 'Migrated from localStorage E2E',
          },
        ])
      );
    });

    // 2. Sign in with callbackUrl=/tracker
    await page.goto('/sign-in?callbackUrl=/tracker');
    await page.getByLabel('Email Address', { exact: true }).fill('demo@hirehunt.dev');
    await page.getByLabel('Password', { exact: true }).fill('HireHuntDemo123!');
    await page.getByRole('main').getByRole('button', { name: 'Sign In', exact: true }).click();

    // 3. Open Application Tracker tab and verify it syncs to DB and clears localStorage
    await expect(page).toHaveURL(/\/tracker/);
    await page.getByRole('tab', { name: 'Application Tracker' }).click();
    await expect(page.getByText('Synced to account')).toBeVisible({ timeout: 10000 });

    const remainingLocal = await page.evaluate(() =>
      window.localStorage.getItem('hire-hunt-applications')
    );
    expect(remainingLocal).toBeNull();

    // 4. Verify persisted in /api/applications and clean up the E2E record
    const appsResponse = await page.request.get('/api/applications');
    expect(appsResponse.status()).toBe(200);
    const data = (await appsResponse.json()) as {
      applications: Array<{ id: string; jobId: string; notes: string }>;
    };
    const migrated = data.applications.find((a) => a.jobId === 'job-e2e-sync-1');
    expect(migrated).toBeDefined();
    expect(migrated?.notes).toBe('Migrated from localStorage E2E');

    if (migrated) {
      const delRes = await page.request.delete(`/api/applications/${migrated.id}`);
      expect(delRes.status()).toBe(200);
    }
  });

  test('health endpoint reports connected PostgreSQL with seeded jobs', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    const data = (await response.json()) as {
      ok: boolean;
      database: string;
      counts: { jobs: number; collections: number };
    };
    expect(data.ok).toBe(true);
    expect(data.database).toBe('connected');
    expect(data.counts.jobs).toBeGreaterThanOrEqual(200);
    expect(data.counts.collections).toBeGreaterThanOrEqual(13);
  });
});
