import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { email, fakeJwt, mockProvider, password, signIn, user, corsHeaders } from '../support/auth-provider';

async function mockGoogle(page: Page, options: { enabled?: boolean; denied?: boolean } = {}) {
  let exchanges = 0, challenge = '';
  const googleUser = { ...user, email: 'student@synthetic.edu.pk', app_metadata: { provider: 'google', providers: ['google'] } };
  const code = 'synthetic-google-code-for-browser-test';
  await page.context().route('https://**/*', async route => {
    const request = route.request(), url = new URL(request.url()), headers = corsHeaders;
    if (url.hostname !== 'sathchalo-browser-test.supabase.co') return route.abort('blockedbyclient');
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.endsWith('/get_google_sign_in_setup')) return route.fulfill({ headers, json: { enabled: options.enabled ?? true, emailSuffix: '.edu.pk' } });
    if (url.pathname.endsWith('/authorize')) {
      expect(url.searchParams.get('provider')).toBe('google');
      expect(url.searchParams.get('code_challenge_method')).toBe('s256');
      challenge = url.searchParams.get('code_challenge')!;
      const destination = new URL(url.searchParams.get('redirect_to')!);
      expect(destination.origin).toBe('http://127.0.0.1:8092'); expect(destination.pathname).toBe('/auth/callback');
      destination.searchParams.set(options.denied ? 'error' : 'code', options.denied ? 'access_denied' : code);
      return route.fulfill({ status: 302, headers: { ...headers, location: destination.toString() } });
    }
    if (url.pathname.endsWith('/token')) {
      expect(url.searchParams.get('grant_type')).toBe('pkce');
      const body = request.postDataJSON(); expect(body.auth_code).toBe(code);
      expect(createHash('sha256').update(body.code_verifier).digest('base64url')).toBe(challenge);
      exchanges++;
      return route.fulfill({ headers, json: { access_token: fakeJwt, refresh_token: 'synthetic-google-refresh-not-real', expires_in: 3600, token_type: 'bearer', user: googleUser } });
    }
    if (url.pathname.endsWith('/user')) return route.fulfill({ headers, json: googleUser });
    if (url.pathname.endsWith('/get_call_setup')) return route.fulfill({ headers, json: { canTry: false } });
    if (url.pathname.startsWith('/rest/v1/')) return route.fulfill({ headers, json: [] });
    return route.abort('blockedbyclient');
  });
  return { exchanges: () => exchanges };
}

for (const entry of ['/sign-in', '/sign-up']) test(`${entry} university Google popup exchanges the matching PKCE code and opens restricted Home`, async ({ page }) => {
  const observed = await mockGoogle(page);
  await page.goto(entry);
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  await expect(page).toHaveURL('/home');
  await expect(page.getByTestId('screen-portal-home')).toBeVisible();
  expect(observed.exchanges()).toBe(1);
  const persisted = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(' '));
  expect(persisted).not.toContain(fakeJwt); expect(persisted).not.toContain('synthetic-google-refresh');
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Password & sign-in', exact: true }).click();
  await expect(page.getByText('You signed in with Google. Manage that password in your Google account.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Current password', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await page.getByRole('tab', { name: 'Requests', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Apply for student access', exact: true })).toBeVisible();
});

for (const entry of ['/sign-in', '/sign-up']) test(`${entry} Google provider denial returns safely without a code exchange or an account`, async ({ page }) => {
  const observed = await mockGoogle(page, { denied: true }); await page.goto(entry);
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Use your university Google account ending in .edu.pk.');
  await expect(page).toHaveURL(entry); expect(observed.exchanges()).toBe(0);
  await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: entry === '/sign-up' ? 'I have an account' : 'Create account', exact: true }).click();
  await expect(page).toHaveURL(entry === '/sign-up' ? '/sign-in' : '/sign-up');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('disabled server policy opens no Google window and retains provisioned sign-in', async ({ page }) => {
  const observed = await mockGoogle(page, { enabled: false }); await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Google sign-in is not ready yet.');
  expect(page.context().pages()).toHaveLength(1); expect(observed.exchanges()).toBe(0);
});

test('a standalone callback cannot establish a session and clears its code from the URL', async ({ page }) => {
  const observed = await mockGoogle(page); await page.goto('/auth/callback?code=synthetic-standalone-code');
  await expect(page).toHaveURL('/auth/callback');
  await expect(page.getByRole('button', { name: 'Back to sign in', exact: true })).toBeVisible();
  expect(observed.exchanges()).toBe(0);
});

test('provisioned sign-in, password change and sign-out use the auth provider without granting student privileges', async ({ page }) => {
  const requests = await mockProvider(page);
  await signIn(page);
  await expect(page).toHaveURL('/home');
  await expect(page.getByTestId('screen-portal-home')).toBeVisible();
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Password & sign-in', exact: true }).click();
  await expect(page.getByText('Account signed in', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Student verification', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Driver verification', exact: true })).toBeVisible();
  await expect(page.getByText('Manage your password here.', { exact: true })).toBeVisible();
  const accountTitle = page.getByText('Account signed in', { exact: true });
  const accountEmail = page.getByTestId('screen-account-support').getByText(email, { exact: true });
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
  await expect(page.getByRole('alert')).toHaveText('Your password has been updated.');
  expect(requests.passwordChanges).toBe(1);
  expect(requests.signIns).toBe(1);
  await expect(page.getByLabel('New password', { exact: true })).toHaveValue('');
  const browserStorage = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(' '));
  expect(browserStorage).not.toContain(fakeJwt);
  expect(browserStorage).not.toContain(password);
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page).toHaveURL('/account');
  await page.getByRole('tab', { name: 'Home', exact: true }).click();
  await expect(page).toHaveURL('/home');
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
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
  await expect(page).toHaveURL('/home');
  await page.reload();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByRole('button', { name: 'Change temporary password', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
  expect(requests.passwordChanges).toBe(0);
});

test('local sign-out clears the account even when the revocation endpoint is offline', async ({ page }) => {
  await mockProvider(page, { offlineLogout: true });
  await signIn(page);
  await expect(page).toHaveURL('/home');
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
  await page.goto('/account-support');
  await expect(page.getByText('Contact your university reviewer', { exact: true })).toBeVisible();
});
