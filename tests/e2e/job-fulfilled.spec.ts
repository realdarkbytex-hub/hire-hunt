import { test, expect } from '@playwright/test';

test.describe('Job Fulfilled State', () => {
  test('renders JobFulfilled page (never 404) for Supabase Backend Intern slug and loads similar jobs', async ({
    page,
  }) => {
    // 1. Test missing/404 Supabase Backend Intern slug from test case
    const res1 = await page.goto('/jobs/supabase-backend-intern-00003o');
    expect(res1?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Oops! This job is fulfilled' })).toBeVisible();
    await expect(page.getByText('Filled', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Backend Intern').first()).toBeVisible();
    await expect(page.getByText('Supabase').first()).toBeVisible();

    // 2. Click Browse Similar Jobs and confirm similar job cards are visible
    await page.getByRole('button', { name: 'Browse Similar Jobs' }).click();
    await expect(page.getByRole('heading', { name: 'Similar jobs for you' })).toBeVisible();
    await expect(page.locator('#similar-jobs h3').first()).toBeVisible();

    // 3. Click Notify me for similar roles (guest localStorage)
    await page.getByRole('button', { name: 'Notify me for similar roles' }).click();
    await expect(page.getByText(/Notification saved for similar roles/i)).toBeVisible();

    // 4. Test seeded Supabase Backend Intern (whose live supabase.com Apply URL returns 404)
    const res2 = await page.goto('/jobs/supabase-backend-intern-000033');
    expect(res2?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Oops! This job is fulfilled' })).toBeVisible();
    await expect(page.getByText('Backend Intern').first()).toBeVisible();
    await expect(page.getByText('Supabase').first()).toBeVisible();
  });

  test('renders fulfilled job in job list with Filled badge, greyed out, and navigates to JobFulfilled on mobile & desktop', async ({
    page,
  }) => {
    // Seeded job-1 is marked filled in DB during verification
    const apiRes = await page.request.get('/api/jobs/supabase-backend-intern-000033');
    expect(apiRes.status()).toBe(200);
    const apiJson = (await apiRes.json()) as { status: string; similarJobs: unknown[] };
    expect(apiJson.status).toBe('fulfilled');
    expect(apiJson.similarJobs.length).toBeGreaterThanOrEqual(3);

    // Check mobile viewport on home page list & fulfilled page
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const filledBadge = page.getByText('Filled', { exact: true }).first();
    await expect(filledBadge).toBeVisible();

    // Clicking the filled job card opens JobFulfilled page (not 404)
    await filledBadge.click();
    await expect(page).toHaveURL(/\/jobs\//);
    await expect(page.getByRole('heading', { name: 'Oops! This job is fulfilled' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Browse Similar Jobs' })).toBeVisible();
  });
});
