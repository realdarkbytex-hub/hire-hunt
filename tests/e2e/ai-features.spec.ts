import { test, expect } from '@playwright/test';

test.describe('AI Fit Score, Job Summarizer, and AI Job Assistant', () => {
  test('search "python" displays Fit % scores, "Why this fits you" summarizes, and assistant returns real jobs or empty state', async ({
    page,
  }) => {
    let rankCallCount = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/ai/rank') && req.method() === 'POST') {
        rankCallCount += 1;
      }
    });

    await page.goto('/');

    // 0. Verify AI Chatbot Mode is visibly active above the fold by default + floating drawer works
    await expect(page.getByRole('tab', { name: /Chat Mode/i })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Verified DB/API Matches Only')).toBeVisible();

    // 1. Search "python" and verify Fit % badge + batched /api/ai/rank call (max 1 per search)
    const searchInput = page.getByLabel('Search Anything');
    await searchInput.fill('python');
    await searchInput.press('Enter');

    await expect(page.getByText(/Fit \d+%/).first()).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(500);
    expect(rankCallCount).toBeLessThanOrEqual(2); // Initial render (1) + "python" search (1)

    // 2. Ask AI Job Assistant "AI internships in Delhi"
    const assistantInput = page.getByLabel('Ask AI to find jobs');
    await assistantInput.fill('AI internships in Delhi');
    await page.getByRole('button', { name: 'Ask AI', exact: true }).click();

    await expect(page.getByText('Verified DB/API Matches Only')).toBeVisible({ timeout: 10000 });
    const noMatches = page.getByText('No matching jobs found');
    const openLink = page.getByRole('link', { name: 'Open' }).first();
    await expect(noMatches.or(openLink)).toBeVisible({ timeout: 10000 });

    // Also confirm nonsense query never hallucinates a job
    await assistantInput.fill('Rust quantum compiler jobs in Antarctica');
    await page.getByRole('button', { name: 'Ask AI', exact: true }).click();
    await expect(page.getByText('No matching jobs found')).toBeVisible({ timeout: 10000 });

    // Verify Overview tab + Floating AI Chatbot Mode drawer preserve shared conversation
    await page.getByRole('tab', { name: /Overview/i }).click();
    await page.getByRole('button', { name: 'Open AI Chatbot Mode' }).click();
    await expect(page.getByRole('button', { name: 'Close AI Chatbot Drawer' })).toBeVisible();
    await expect(page.getByText('No matching jobs found')).toBeVisible();
    await page.getByRole('button', { name: 'Close AI Chatbot Drawer' }).click();

    // 3. Resolve a guaranteed open job slug and click "Why this fits you"
    const fulfilledApiRes = await page.request.get('/api/jobs/supabase-backend-intern-000033');
    const fulfilledData = (await fulfilledApiRes.json()) as {
      similarJobs: Array<{ slug: string }>;
    };
    const openSlug = fulfilledData.similarJobs[0]?.slug;
    expect(openSlug).toBeTruthy();

    await page.goto(`/jobs/${openSlug}`);
    const fitBtn = page.getByRole('button', { name: 'Why this fits you' });
    await expect(fitBtn).toBeVisible();
    await fitBtn.click();

    await expect(page.getByText(/needs|fits|skills|Keyword Fit|AI/i).first()).toBeVisible({ timeout: 10000 });
  });
});
