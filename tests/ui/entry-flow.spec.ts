import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('welcome preserves the approved assets and opens sign-in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const productFont = await page.getByText('SathChalo', { exact: true }).evaluate((element) => getComputedStyle(element).fontFamily);
  expect(productFont).toContain('Manrope_700Bold');

  const illustration = page.getByRole('img', { name: 'Illustrative route from Johar Town to PUCIT using public pickup points.' });
  await expect(illustration).toBeVisible();
  const bounds = await illustration.boundingBox();
  expect(bounds?.width).toBeCloseTo(345, 0);
  expect(bounds?.height).toBeCloseTo(285, 0);
  await expect(page.locator('svg')).toHaveCount(2);

  await mkdir('.cache/ui', { recursive: true });
  await page.screenshot({ path: '.cache/ui/welcome-393.png' });
  await page.getByRole('button', { name: 'Get started', exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByLabel('Account email', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password');
  const activeScreen = page.getByTestId('screen-sign-in');
  await expect(activeScreen.locator('svg')).toHaveCount(4);
  const iconSizes = await activeScreen.locator('svg').evaluateAll((elements) => elements.map((element) => ({ width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height })));
  for (const icon of iconSizes) {
    expect(icon.width).toBeCloseTo(24, 0);
    expect(icon.height).toBeCloseTo(24, 0);
  }
  await page.screenshot({ path: '.cache/ui/sign-in-393.png' });

  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible();
});

test('empty provisioned login stays restricted and explains required fields', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter a valid account email.', { exact: true })).toBeVisible();
  await expect(page.getByText('Enter your password.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('unconfigured authentication cannot grant a local verified session', async ({ page }) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(url.hostname)) externalRequests.push(url.origin);
  });

  await page.goto('/sign-in');
  await page.getByLabel('Account email', { exact: true }).fill('student.demo@example.edu');
  await page.getByLabel('Password', { exact: true }).fill('synthetic-password-only');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Sign-in is temporarily unavailable. Please try again later.');
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(externalRequests).toEqual([]);
});

test('Google entry remains restricted until the provider is integrated', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Sign-in is temporarily unavailable. Please try again later.');
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('a smaller viewport keeps the entry actions reachable without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible();
  const sizes = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  expect(sizes.content).toBeLessThanOrEqual(sizes.viewport);
  await page.getByRole('button', { name: 'I have an account', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
});

test('compact entry screens fit a short phone without unnecessary vertical scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeInViewport({ ratio: 1 });
  const welcomeContent = page.getByTestId('screen-welcome-content');
  await expect.poll(() => welcomeContent.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: '.cache/ui/welcome-320.png' });

  await page.getByRole('button', { name: 'Get started', exact: true }).click();
  const signInContent = page.getByTestId('screen-sign-in-content');
  await expect.poll(() => signInContent.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1);
  await expect(page.getByRole('button', { name: 'Need account access?', exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: '.cache/ui/sign-in-320.png' });
});

test('a keyboard-sized viewport allows necessary scrolling while keeping the action visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/sign-in');
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 420 });
  const content = page.getByTestId('screen-sign-in-content');
  await expect.poll(() => content.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(1);
  await expect.poll(() => content.evaluate((element) => getComputedStyle(element).overflowY)).not.toBe('hidden');
  await page.getByLabel('Password', { exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByLabel('Password', { exact: true })).toBeInViewport({ ratio: 1 });
  const action = page.getByRole('button', { name: 'Sign in', exact: true });
  await expect(action).toBeInViewport({ ratio: 1 });
  expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(48);
});
