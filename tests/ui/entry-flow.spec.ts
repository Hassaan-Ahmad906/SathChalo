import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('welcome preserves the approved assets and separates account creation from sign-in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const productFont = await page.getByText('SathChalo', { exact: true }).evaluate((element) => getComputedStyle(element).fontFamily);
  expect(productFont).toContain('Manrope_700Bold');

  const illustration = page.getByRole('img', { name: 'Illustrative route to a university campus using public pickup points.' });
  await expect(illustration).toBeVisible();
  const bounds = await illustration.boundingBox();
  expect(bounds?.width).toBeCloseTo(345, 0);
  expect(bounds?.height).toBeCloseTo(285, 0);
  await expect(illustration.locator('svg')).toHaveCount(1);

  await mkdir('.cache/ui', { recursive: true });
  await page.screenshot({ path: '.cache/ui/welcome-393.png' });
  await page.getByRole('button', { name: 'Get started', exact: true }).click();
  await expect(page).toHaveURL(/\/sign-up$/);
  await expect(page.getByTestId('screen-sign-up').getByText('Create account', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: '.cache/ui/sign-up-393.png' });
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByTestId('screen-welcome')).toBeVisible();
  await page.getByRole('button', { name: 'I have an account', exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByLabel('Account email', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password');
  const activeScreen = page.getByTestId('screen-sign-in');
  for (const label of ['Go back', 'Appearance', 'Show password']) {
    const button = activeScreen.getByRole('button', { name: label, exact: true });
    const control = (await button.boundingBox())!;
    const glyph = (await button.locator('svg').boundingBox())!;
    expect(control.width).toBeGreaterThanOrEqual(48);
    expect(control.height).toBeGreaterThanOrEqual(48);
    expect(Math.abs(control.x + control.width / 2 - glyph.x - glyph.width / 2)).toBeLessThan(1);
    expect(Math.abs(control.y + control.height / 2 - glyph.y - glyph.height / 2)).toBeLessThan(1);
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

for (const entry of ['/sign-in', '/sign-up']) test(`${entry} Google entry remains restricted when authentication is unconfigured`, async ({ page }) => {
  await page.goto(entry);
  const google = page.getByRole('button', { name: 'Continue with Google', exact: true });
  if (entry === '/sign-up') {
    await expect(google).toBeDisabled();
    await expect(page.getByRole('alert')).toHaveText('Campus options are unavailable. Please try again.');
  } else {
    await google.click();
    await expect(page.getByRole('alert')).toHaveText('Sign-in is temporarily unavailable. Please try again later.');
  }
  await expect(page).toHaveURL(entry);
});

test('narrow dark account creation stays readable and switches back to existing-account sign-in', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL('/sign-up');
  const google = page.getByRole('button', { name: 'Continue with Google', exact: true });
  await expect(google).toBeInViewport({ ratio: 1 });
  expect((await google.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await expect(page.getByRole('button', { name: 'I have an account', exact: true })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '.cache/ui/sign-up-320-dark.png' });
  await page.getByRole('button', { name: 'I have an account', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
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

test('entry screens preserve comfortable spacing and visible actions on a short phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Get started', exact: true })).toBeInViewport({ ratio: 1 });
  const welcomeContent = page.getByTestId('screen-welcome-content');
  expect(await welcomeContent.locator(':scope > div').first().evaluate((element) => Number.parseFloat(getComputedStyle(element).rowGap))).toBeGreaterThanOrEqual(16);
  await page.screenshot({ path: '.cache/ui/welcome-320.png' });

  await page.getByRole('button', { name: 'I have an account', exact: true }).click();
  const signInContent = page.getByTestId('screen-sign-in-content');
  const email = page.getByLabel('Account email', { exact: true });
  const password = page.getByLabel('Password', { exact: true });
  // The approved medium auth style uses 14px entry text below its 15px label.
  expect(await email.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(14);
  const emailBounds = await email.boundingBox();
  const passwordBounds = await password.boundingBox();
  expect(passwordBounds!.y - emailBounds!.y - emailBounds!.height).toBeGreaterThanOrEqual(20);
  const helpCopy = page.getByText('Need account access?', { exact: true });
  expect(await helpCopy.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(15);
  await page.getByRole('button', { name: 'Need account access?', exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Need account access?', exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: '.cache/ui/sign-in-320.png' });
  expect(await signInContent.evaluate((element) => getComputedStyle(element).overflowY)).not.toBe('hidden');
});

test('Google sign-in uses local official artwork, Google Sans and a neutral boundary', async ({ page }) => {
  await page.goto('/sign-in');
  const google = page.getByRole('button', { name: 'Continue with Google', exact: true });
  await expect(google).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(google.locator('img')).toHaveCount(1);
  const image = google.locator('img');
  expect(await image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  expect((await image.boundingBox())?.width).toBe(20);
  const label = google.getByText('Continue with Google', { exact: true });
  expect(await label.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('GoogleSans_500Medium');
  expect(await google.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe('rgb(255, 255, 255)');
  expect((await google.boundingBox())?.height).toBeGreaterThanOrEqual(48);
});

test('appearance supports explicit dark/light choices and remembers the preference', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Appearance', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(page.getByTestId('screen-sign-in')).toHaveCSS('background-color', 'rgb(7, 14, 12)');
  await page.reload();
  await expect(page.getByTestId('screen-sign-in')).toHaveCSS('background-color', 'rgb(7, 14, 12)');
  await page.screenshot({ path: '.cache/ui/sign-in-dark.png' });
  await page.getByRole('button', { name: 'Appearance', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'Light', exact: true }).click();
  await expect(page.getByTestId('screen-sign-in')).toHaveCSS('background-color', 'rgb(244, 247, 245)');
});

test('system appearance responds to the device setting', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.getByTestId('screen-welcome')).toHaveCSS('background-color', 'rgb(7, 14, 12)');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.getByTestId('screen-welcome')).toHaveCSS('background-color', 'rgb(244, 247, 245)');
});

test('branding keeps its full proportions and reduced-motion startup opens welcome', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByTestId('screen-welcome')).toBeVisible();
  await expect(page.getByTestId('screen-brand-startup')).toHaveCount(0);
  const mark = page.getByRole('img', { name: 'SathChalo logo', exact: true });
  await expect(mark).toBeVisible();
  const bounds = (await mark.boundingBox())!;
  expect(bounds.width).toBe(bounds.height);
  expect(await mark.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth === 84 && node.naturalHeight === 84)).toBe(true);
  await page.getByRole('button', { name: 'Get started', exact: true }).click();
  await expect(page.getByTestId('screen-sign-up')).toBeVisible();
  await expect(page.getByTestId('screen-brand-startup')).toHaveCount(0);
});

test('startup displays the complete wordmark while fonts load and then opens welcome', async ({ page }) => {
  let release!: () => void;
  let heldFonts = 0;
  const fonts = new Promise<void>(resolve => { release = resolve; });
  // Expo can serve font URLs as /assets/?unstable_path=..., so match resource type.
  await page.route('**/*', async route => {
    if (route.request().resourceType() === 'font') { heldFonts++; await fonts; }
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect.poll(() => heldFonts).toBeGreaterThan(0);
    const startup = page.getByRole('img', { name: 'Starting SathChalo', exact: true });
    await expect(startup).toBeVisible();
    const bounds = (await startup.boundingBox())!;
    expect(bounds.width / bounds.height).toBeCloseTo(400 / 152, 2);
    await page.screenshot({ path: '.cache/ui/startup-brand.png' });
  } finally { release(); }
  await expect(page.getByTestId('screen-welcome')).toBeVisible();
  await expect(page.getByTestId('screen-brand-startup')).toHaveCount(0);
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
