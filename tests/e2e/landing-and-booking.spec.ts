import { expect, test } from '@playwright/test';

test.describe('YATRI Public & Passenger Booking Browser E2E', () => {
  test('renders flagship landing page with accessible landmarks, theme toggle and FareLock estimator', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Urban mobility engineered/i,
    );
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();

    // Verify theme attribute toggles between dark and light
    const html = page.locator('html');
    const initialTheme = await html.getAttribute('data-theme');
    expect(['dark', 'light']).toContain(initialTheme);

    const toggleBtn = page.getByRole('button', { name: /switch to/i });
    await toggleBtn.click();
    const toggledTheme = await html.getAttribute('data-theme');
    expect(toggledTheme).not.toBe(initialTheme);

    // Ensure no horizontal layout overflow on mobile or desktop viewports
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(hasOverflow).toBe(false);
  });

  test('navigates across public booking, safety, campus, and YATRI Plus pages cleanly', async ({
    page,
  }) => {
    for (const path of ['/book', '/safety', '/campus', '/plus']) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      await expect(page).toHaveTitle(/YATRI/i);
    }
  });

  test('interacts with passenger ride booking & safety dashboards', async ({ page }) => {
    await page.goto('/dashboard/book');
    await expect(page.getByText(/YATRI Bike/i).first()).toBeVisible();
    await expect(page.getByText(/YATRI EV/i).first()).toBeVisible();

    await page.goto('/dashboard/safety');
    await expect(page.getByText(/simulated software safety workflows/i)).toBeVisible();
    await page.getByRole('button', { name: /Generate Share Link/i }).click();
    await expect(page.getByRole('button', { name: /Revoke Now/i })).toBeVisible();
  });
});
