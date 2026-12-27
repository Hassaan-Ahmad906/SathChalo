import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { email, fakeJwt, mockProvider, password, signIn, user, corsHeaders } from '../support/auth-provider';
const catalogue: { name: string; city: string; status: string }[] = JSON.parse(readFileSync('data/pakistan-universities.json', 'utf8')).universities;
const universityOptions = catalogue.filter(u => u.status === 'listed').map((u, n) => ({ ...u, id: '00000000-0000-4000-8000-' + String(n + 1000).padStart(12, '0') }));
async function chooseSignupCampus(page: Page) {
  await page.getByRole('button', { name: /^University:/ }).click();
  await page.getByLabel('Search university', { exact: true }).fill('University of the Punjab');
  await page.getByRole('radio', { name: 'University of the Punjab', exact: true }).click();
  await page.getByRole('button', { name: /^Campus:/ }).click();
  await page.getByRole('radio', { name: 'Main Campus · Lahore', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

async function mockGoogle(page: Page, options: { enabled?: boolean; denied?: boolean; emailEnabled?: boolean } = {}) {
  let exchanges = 0, challenge = '', emailSignups = 0;
  const googleUser = { ...user, email: 'student@synthetic.edu.pk', app_metadata: { provider: 'google', providers: ['google'] } };
  const code = 'synthetic-google-code-for-browser-test';
  await page.context().route('https://**/*', async route => {
    const request = route.request(), url = new URL(request.url()), headers = corsHeaders;
    if (url.hostname !== 'sathchalo-browser-test.supabase.co') return route.abort('blockedbyclient');
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.endsWith('/get_email_sign_up_setup')) return route.fulfill({ headers, json: { enabled: options.emailEnabled ?? true, emailSuffix: '.edu.pk' } });
    if (url.pathname.endsWith('/signup')) {
      emailSignups++; expect(request.postDataJSON()).toMatchObject({ email: 'student@synthetic.edu.pk', password: 'synthetic-registration-password' });
      return route.fulfill({ headers, json: { ...user, email: 'student@synthetic.edu.pk', email_confirmed_at: null } });
    }
    if (url.pathname.endsWith('/verify')) {
      const body = request.postDataJSON(); expect(body.type).toBe('email');
      if (body.token !== '654321') return route.fulfill({ status: 403, headers, json: { code: 'otp_expired', msg: 'Private upstream error' } });
      return route.fulfill({ headers, json: { access_token: fakeJwt, refresh_token: 'synthetic-email-refresh', expires_in: 3600, token_type: 'bearer', user: { ...user, email: 'student@synthetic.edu.pk' } } });
    }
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
    if (url.pathname.endsWith('/universities')) return route.fulfill({ headers, json: universityOptions });
    if (url.pathname.endsWith('/campuses')) {
      const university = universityOptions.find(u => 'eq.' + u.id === url.searchParams.get('university_id'));
      return route.fulfill({ headers, json: university ? [{ id: '00000000-0000-4000-8000-000000009999', university_id: university.id, name: 'Main Campus', city: university.city }] : [] });
    }
    if (url.pathname.startsWith('/rest/v1/')) return route.fulfill({ headers, json: [] });
    return route.abort('blockedbyclient');
  });
  return { exchanges: () => exchanges, emailSignups: () => emailSignups };
}

test('university email registration waits for inbox confirmation before Home and preserves campus choice', async ({ page }) => {
  const observed = await mockGoogle(page); await page.goto('/sign-up'); await chooseSignupCampus(page);
  await page.getByRole('button', { name: 'Use university email', exact: true }).click();
  await expect(page.getByTestId('screen-email-signup')).toBeVisible();
  await page.getByLabel('University email', { exact: true }).fill('personal@gmail.com');
  await page.getByLabel('Password', { exact: true }).fill('synthetic-registration-password');
  await page.getByLabel('Confirm password', { exact: true }).fill('synthetic-registration-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('ending in .edu.pk'); expect(observed.emailSignups()).toBe(0);
  await page.getByLabel('University email', { exact: true }).fill('student@synthetic.edu.pk');
  await page.getByLabel('Password', { exact: true }).fill('synthetic-registration-password');
  await page.getByLabel('Confirm password', { exact: true }).fill('synthetic-registration-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByLabel('Confirmation code', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Resend in/ })).toBeDisabled(); expect(observed.emailSignups()).toBe(1);
  await page.getByLabel('Confirmation code', { exact: true }).fill('111111');
  await page.getByRole('button', { name: 'Confirm & continue', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('code could not be confirmed');
  await page.getByLabel('Confirmation code', { exact: true }).fill('654321');
  await page.getByRole('button', { name: 'Confirm & continue', exact: true }).click();
  await expect(page).toHaveURL('/home');
  const persisted = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(' '));
  expect(persisted).not.toContain('synthetic-registration-password'); expect(persisted).not.toContain('synthetic-email-refresh');
});
test('closed email setup prevents signup requests and keeps Google access available', async ({ page }) => {
  const observed = await mockGoogle(page, { emailEnabled: false }); await page.goto('/sign-up'); await chooseSignupCampus(page);
  await page.getByRole('button', { name: 'Use university email', exact: true }).click();
  await page.getByLabel('University email', { exact: true }).fill('student@synthetic.edu.pk');
  await page.getByLabel('Password', { exact: true }).fill('synthetic-registration-password');
  await page.getByLabel('Confirm password', { exact: true }).fill('synthetic-registration-password');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Email registration is temporarily unavailable');
  expect(observed.emailSignups()).toBe(0);
});

for (const entry of ['/sign-in', '/sign-up']) test(`${entry} university Google popup exchanges the matching PKCE code and opens restricted Home`, async ({ page }) => {
  const observed = await mockGoogle(page);
  await page.goto(entry);
  if (entry === '/sign-up') await chooseSignupCampus(page);
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  // The popup cold-loads a second Expo page before the opener can exchange its
  // code. Bound that development-server wait without changing app deadlines.
  await expect(page).toHaveURL('/home', { timeout: 30_000 });
  await expect(page.getByTestId('screen-portal-home')).toBeVisible();
  expect(observed.exchanges()).toBe(1);
  const persisted = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(' '));
  expect(persisted).not.toContain(fakeJwt); expect(persisted).not.toContain('synthetic-google-refresh');
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Account support', exact: true }).click();
  await expect(page.getByText('You signed in with Google. Manage that password in your Google account.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Current password', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await page.getByRole('tab', { name: 'Requests', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Apply for student access', exact: true })).toBeVisible();
  if (entry === '/sign-up') {
    await page.getByRole('button', { name: 'Apply for student access', exact: true }).click();
    await expect(page.getByRole('button', { name: 'University: University of the Punjab', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Campus: Main Campus · Lahore', exact: true })).toBeVisible();
    await expect(page.getByLabel('Full legal name', { exact: true })).toHaveValue('');
  }
});

for (const entry of ['/sign-in', '/sign-up']) test(`${entry} Google provider denial returns safely without a code exchange or an account`, async ({ page }) => {
  const observed = await mockGoogle(page, { denied: true }); await page.goto(entry);
  if (entry === '/sign-up') await chooseSignupCampus(page);
  await page.getByRole('button', { name: 'Continue with Google', exact: true }).click();
  // Provider denial also returns through the cold-loaded popup callback page.
  await expect(page.getByRole('alert')).toContainText('Use your university Google account ending in .edu.pk.', { timeout: 30_000 });
  await expect(page).toHaveURL(entry); expect(observed.exchanges()).toBe(0);
  await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: entry === '/sign-up' ? 'I have an account' : 'Create account', exact: true }).click();
  await expect(page).toHaveURL(entry === '/sign-up' ? '/sign-in' : '/sign-up');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('signup requires a real campus choice and changing university clears that choice', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ colorScheme: 'dark' });
  const observed = await mockGoogle(page); await page.goto('/sign-up');
  const google = page.getByRole('button', { name: 'Continue with Google', exact: true });
  await expect(google).toBeDisabled();
  await chooseSignupCampus(page); await expect(google).toBeEnabled();
  await expect(google).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '.cache/ui/national-signup-320-dark.png' });
  await page.getByRole('button', { name: /^University:/ }).click();
  await page.getByLabel('Search university', { exact: true }).fill('COMSATS University');
  await page.getByRole('radio', { name: 'COMSATS University, Islamabad', exact: true }).click();
  await expect(google).toBeDisabled(); expect(observed.exchanges()).toBe(0);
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
  await page.getByRole('button', { name: 'Account support', exact: true }).click();
  await expect(page.getByText('Account signed in', { exact: true })).toBeVisible();
  await expect(page.getByText('University support', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Current password', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Change password', exact: true }).click();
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
  await page.getByRole('button', { name: 'Update password', exact: true }).click();
  await expect(page.getByText('Use at least 12 characters.', { exact: true })).toBeVisible();
  expect(requests.passwordChanges).toBe(0);
  await page.getByLabel('New password', { exact: true }).fill('new-synthetic-long-password');
  await page.getByLabel('Confirm new password', { exact: true }).fill('new-synthetic-long-password');
  await page.getByRole('button', { name: 'Update password', exact: true }).click();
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
  await expect(page.getByRole('button', { name: 'Update password', exact: true })).toHaveCount(0);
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

test('password recovery uses an inbox code and never opens Home with its temporary session', async ({ page }) => {
  await mockProvider(page);
  const recovered = { ...user, email: 'student@synthetic.edu.pk' };
  let updates = 0, sends = 0;
  await page.route('https://sathchalo-browser-test.supabase.co/auth/v1/recover', async route => {
    sends++; expect(route.request().postDataJSON().email).toBe(recovered.email);
    await route.fulfill({ headers: corsHeaders, json: {} });
  });
  await page.route('https://sathchalo-browser-test.supabase.co/auth/v1/verify', async route => {
    const body = route.request().postDataJSON(); expect(body.type).toBe('recovery');
    await route.fulfill({ headers: corsHeaders, status: body.token === '654321' ? 200 : 403,
      json: body.token !== '654321' ? { code: 'otp_expired', msg: 'Private upstream error' } : { access_token: fakeJwt, refresh_token: 'synthetic-recovery-refresh', expires_in: 3600, token_type: 'bearer', user: recovered } });
  });
  await page.route('https://sathchalo-browser-test.supabase.co/auth/v1/user', async route => {
    if (route.request().method() === 'PUT') { updates++; expect(route.request().postDataJSON()).toEqual({ password: 'synthetic-new-reset-password', code_challenge: null, code_challenge_method: null }); }
    await route.fulfill({ headers: corsHeaders, json: recovered });
  });
  await page.goto('/sign-in'); await page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
  await page.getByLabel('University email', { exact: true }).fill(recovered.email);
  await page.getByRole('button', { name: 'Send reset code', exact: true }).click();
  await expect(page.getByLabel('Reset code', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Resend in/ })).toBeDisabled();
  for (const token of ['111111', '654321']) {
    await page.getByLabel('Reset code', { exact: true }).fill(token);
    await page.getByLabel('New password', { exact: true }).fill('synthetic-new-reset-password');
    await page.getByLabel('Confirm password', { exact: true }).fill('synthetic-new-reset-password');
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    if (token === '111111') { await expect(page.getByRole('alert')).toContainText('invalid or has expired'); expect(updates).toBe(0); }
  }
  await expect(page.getByRole('alert')).toContainText('Password changed. Sign in');
  await expect(page).toHaveURL('/reset-password'); expect(updates).toBe(1); expect(sends).toBe(1);
  await page.getByRole('button', { name: 'Back to sign in', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
  const persisted = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(' '));
  expect(persisted).not.toContain('synthetic-recovery-refresh'); expect(persisted).not.toContain('synthetic-new-reset-password');
});
