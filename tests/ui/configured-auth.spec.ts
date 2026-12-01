import { expect, type Page, test } from '@playwright/test';

const email = 'student.demo@example.edu';
const password = 'synthetic-temporary-password';
const user = {
  id: '11111111-2222-4333-8444-555555555555', aud: 'authenticated', role: 'authenticated', email,
  email_confirmed_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z',
  app_metadata: { provider: 'email', providers: ['email'] },
  // Client-controlled metadata must never grant student/staff privileges.
  user_metadata: { student_verified: true, role: 'system_admin' },
};
const fakeJwt = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600, role: 'authenticated' })).toString('base64url')}.synthetic-signature-not-valid`;

async function mockProvider(page: Page, options: { reject?: boolean; offlineLogout?: boolean } = {}) {
  const requests = { passwordChanges: 0, signIns: 0 };
  await page.route('https://**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname !== 'sathchalo-browser-test.supabase.co') return route.abort('blockedbyclient');
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PUT,OPTIONS' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.endsWith('/token')) {
      requests.signIns += 1;
      expect(request.postDataJSON()).toMatchObject({ email, password });
      return route.fulfill({ status: options.reject ? 400 : 200, headers, json: options.reject ? { code: 'invalid_credentials', msg: 'Invalid login credentials' } : {
        access_token: fakeJwt, refresh_token: 'synthetic-refresh-token-not-real', token_type: 'bearer', expires_in: 3600, user,
      } });
    }
    if (url.pathname.endsWith('/user')) {
      if (request.method() === 'PUT') {
        requests.passwordChanges += 1;
        expect(request.postDataJSON()).toMatchObject({ password: 'new-synthetic-long-password', current_password: password });
      }
      return route.fulfill({ status: 200, headers, json: user });
    }
    if (url.pathname.endsWith('/logout')) {
      if (options.offlineLogout) return route.abort('internetdisconnected');
      return route.fulfill({ status: 204, headers });
    }
    return route.abort('blockedbyclient');
  });
  return requests;
}

async function signIn(page: Page) {
  await page.goto('/sign-in');
  await page.getByLabel('Account email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test('provisioned sign-in, password change and sign-out use the auth provider without granting student privileges', async ({ page }) => {
  const requests = await mockProvider(page);
  await signIn(page);
  await expect(page).toHaveURL('/account-support');
  await expect(page.getByText('Account signed in', { exact: true })).toBeVisible();
  await expect(page.getByText('Your account is authenticated. Student and driver access still require separate university approval.', { exact: true })).toBeVisible();
  const accountTitle = page.getByText('Account signed in', { exact: true });
  const accountEmail = page.getByText(email, { exact: true });
  await expect(accountEmail).toBeVisible();
  expect((await accountEmail.boundingBox())!.x).toBeCloseTo((await accountTitle.boundingBox())!.x, 0);
  expect(await accountEmail.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(15);
  expect((await page.getByText('Change password', { exact: true }).boundingBox())!.x).toBeCloseTo((await page.getByText('Current password', { exact: true }).boundingBox())!.x, 0);
  await expect(page.getByRole('link', { name: /admin|book a ride|publish ride/i })).toHaveCount(0);
  await page.getByLabel('Current password', { exact: true }).fill(password);
  await page.getByLabel('New password', { exact: true }).fill('short');
  await page.getByLabel('Confirm new password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Change temporary password', exact: true }).click();
  await expect(page.getByText('Use at least 12 characters.', { exact: true })).toBeVisible();
  expect(requests.passwordChanges).toBe(0);
  await page.getByLabel('New password', { exact: true }).fill('new-synthetic-long-password');
  await page.getByLabel('Confirm new password', { exact: true }).fill('new-synthetic-long-password');
  await page.getByRole('button', { name: 'Change temporary password', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Password updated. University verification is still required before using rides or messages.');
  expect(requests.passwordChanges).toBe(1);
  expect(requests.signIns).toBe(1);
  await expect(page.getByLabel('New password', { exact: true })).toHaveValue('');
  const browserStorage = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(' '));
  expect(browserStorage).not.toContain(fakeJwt);
  expect(browserStorage).not.toContain(password);
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: 'Get started', exact: true }).click();
  await expect(page).toHaveURL('/account-support');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
});

test('rejected credentials cannot create an authenticated account', async ({ page }) => {
  await mockProvider(page, { reject: true });
  await signIn(page);
  await expect(page.getByRole('alert')).toHaveText('Unable to sign in. Check your account details or try again shortly.');
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
});

test('a browser reload forgets the in-memory session and blocks password updates', async ({ page }) => {
  const requests = await mockProvider(page);
  await signIn(page);
  await expect(page).toHaveURL('/account-support');
  await page.reload();
  await expect(page.getByText('Contact your university reviewer', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change temporary password', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
  expect(requests.passwordChanges).toBe(0);
});

test('local sign-out clears the account even when the revocation endpoint is offline', async ({ page }) => {
  await mockProvider(page, { offlineLogout: true });
  await signIn(page);
  await expect(page).toHaveURL('/account-support');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
  await page.goto('/account-support');
  await expect(page.getByText('Contact your university reviewer', { exact: true })).toBeVisible();
});
