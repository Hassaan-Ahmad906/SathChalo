import { expect, test } from '@playwright/test';

test('icon controls have accessible names and password reveal requires a deliberate tap', async ({ page }) => {
  await page.goto('/sign-in');
  const appearance = page.getByRole('button', { name: 'Appearance', exact: true });
  await expect(appearance).toHaveText('');
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('synthetic-display-test');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  await expect(password).toHaveJSProperty('type', 'text');
  await page.getByRole('button', { name: 'Hide password', exact: true }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await appearance.click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toHaveCount(0);
});

test('scroll indicators are hidden while touch scrolling keeps content reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 420 });
  await page.goto('/sign-in');
  const content = page.getByTestId('screen-sign-in-content');
  await expect.poll(() => content.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(1);
  expect(await content.evaluate((element) => getComputedStyle(element).scrollbarWidth)).toBe('none');
  await page.getByRole('button', { name: 'Need account access?', exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Need account access?', exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeInViewport({ ratio: 1 });
});

test('browser branding uses the SathChalo title and a complete square icon', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('SathChalo');
  const favicon = page.locator('link[rel~="icon"]');
  // Metro serves the configured favicon at the browser's default location in development.
  const href = await favicon.count() ? await favicon.first().getAttribute('href') : '/favicon.ico';
  const response = await page.request.get(href!);
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toMatch(/^image\//);
  const dimensions = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src!;
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  }, href);
  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.width).toBe(dimensions.height);
});
