import { expect, test, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, signIn, user } from '../support/auth-provider';

async function portalProvider(page: Page, status: string | null, expiry: string | null = '2099-12-01T00:00:00Z') {
  const state = { status, failed: false, writes: 0 };
  await mockProvider(page, {}, async (route) => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() !== 'GET') state.writes++;
    expect(request.method()).toBe('GET');
    if (url.pathname.endsWith('/staff_assignments')) return route.fulfill({ headers: corsHeaders, json: [] });
    if (url.pathname.endsWith('/profiles')) {
      expect(url.searchParams.get('id')).toBe(`eq.${user.id}`);
      expect(url.searchParams.get('select')).toBe('full_name,verification_status,verification_valid_until');
      return route.fulfill({ headers: corsHeaders, status: state.failed ? 503 : 200,
        json: state.failed ? { message: 'PRIVATE DATABASE DETAIL' } : state.status ? [{ full_name: 'Ayaan Demo', verification_status: state.status, verification_valid_until: expiry }] : [] });
    }
    return route.abort('blockedbyclient');
  });
  return state;
}

for (const [status, label, request] of [
  [null, 'Student access', 'Apply for student access'],
  ['draft', 'Continue your request', 'Continue student request'],
  ['pending', 'Under review', 'View student request'],
  ['rejected', 'An update is needed', 'Update student request'],
  ['suspended', 'Contact your university', 'View student status'],
  ['deactivated', 'Contact your university', 'View student status'],
] as const) {
  test(`${status ?? 'new'} account enters home without a verification barrier`, async ({ page }) => {
    const state = await portalProvider(page, status);
    await signIn(page);
    await expect(page).toHaveURL('/home');
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    await expect(page.getByLabel('CNIC number', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Find a ride', exact: true })).toBeEnabled();
    await page.getByRole('tab', { name: 'Requests', exact: true }).click();
    await expect(page.getByRole('button', { name: request, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Become a driver', exact: true })).toBeEnabled();
    await page.getByRole('tab', { name: 'Home', exact: true }).click();
    await expect(page.getByTestId('screen-portal-home')).toBeVisible();
    expect(state.writes).toBe(0);
  });
}

test('approved student has no application nag; revocation is refreshed on returning home', async ({ page }) => {
  const state = await portalProvider(page, 'verified');
  await signIn(page);
  await expect(page.getByText('Student approved', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /student access|student request/ })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/auth/portal-approved.png' });
  await page.getByRole('tab', { name: 'Requests', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View student approval', exact: true })).toBeVisible();
  state.status = 'suspended';
  await page.getByRole('tab', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Contact your university', exact: true })).toBeVisible();
  await expect(page.getByText('Student approved', { exact: true })).toHaveCount(0);
  expect(state.writes).toBe(0);
});

test('expired approval shows renewal and never a current approval badge', async ({ page }) => {
  await portalProvider(page, 'verified', '2020-01-01T00:00:00Z');
  await signIn(page);
  await expect(page.getByRole('button', { name: 'Time to renew', exact: true })).toBeVisible();
  await expect(page.getByText('Student approved', { exact: true })).toHaveCount(0);
});

test('failed updates keep navigation available, expose no private error and can be retried', async ({ page }) => {
  const state = await portalProvider(page, null); state.failed = true;
  await signIn(page);
  await expect(page.getByRole('button', { name: 'Retry updates', exact: true })).toBeVisible();
  await expect(page.getByText('PRIVATE DATABASE DETAIL')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Student access', exact: true })).toHaveCount(0);
  state.failed = false;
  await page.getByRole('button', { name: 'Retry updates', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Student access', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'How it works', exact: true }).click();
  await expect(page.getByText('1. Apply for student access from Requests.', { exact: true })).toBeVisible();
});

test('narrow dark portal keeps navigation in reach, readable text and no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await portalProvider(page, 'pending');
  await signIn(page);
  const screen = page.getByTestId('screen-portal-home');
  await screen.getByRole('button', { name: 'Appearance', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(screen).toHaveCSS('background-color', 'rgb(7, 14, 12)');
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toHaveCount(0);
  for (const label of ['Home', 'Requests', 'Account']) {
    const tab = page.getByRole('tab', { name: label, exact: true });
    await expect(tab).toBeInViewport({ ratio: 1 });
    expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    const contained = await tab.evaluate(node => { const icon = node.firstElementChild!.getBoundingClientRect(), target = node.getBoundingClientRect(); return icon.left >= target.left && icon.right <= target.right && icon.top >= target.top && icon.bottom <= target.bottom; });
    expect(contained).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.getByText('Plan your next commute', { exact: true }).evaluate((node) => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(15);
  await page.screenshot({ path: 'test-results/auth/portal-narrow-dark.png' });
  await page.getByRole('tab', { name: 'Requests', exact: true }).click();
  await expect(page.getByTestId('screen-portal-requests')).toBeVisible();
  await expect(page.getByRole('button', { name: 'View student request', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/auth/portal-requests-dark.png' });
});

test('signed-out portal deep links return to sign-in', async ({ page }) => {
  await mockProvider(page);
  for (const route of ['/home', '/requests', '/account']) {
    await page.goto(route);
    await expect(page).toHaveURL('/sign-in');
    await expect(page.getByTestId('screen-portal-home')).toHaveCount(0);
  }
});
