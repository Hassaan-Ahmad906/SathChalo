import { expect, test, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, signIn, user } from '../support/auth-provider';

const university = '00000000-0000-4000-8000-000000000011';
const campus = '00000000-0000-4000-8000-000000000021';
const factor = '00000000-0000-4000-8000-000000000061';
const pendingFactor = '00000000-0000-4000-8000-000000000062';
const otherFactor = '00000000-0000-4000-8000-000000000063';
const secret = 'A'.repeat(32); // Synthetic fixture only, never an enrolled provider secret.
async function provider(page: Page, options: { assigned?: boolean; verified?: boolean; incomplete?: boolean; invalidCode?: boolean } = {}) {
  const state = { assigned: options.assigned !== false, verified: !!options.verified, incomplete: !!options.incomplete, enrolled: 0, challenged: 0, verifiedCalls: 0, removed: [] as string[] };
  let activeFactor = state.incomplete ? pendingFactor : factor;
  const factors = () => state.verified ? [{ id: activeFactor, factor_type: 'totp', status: 'verified', friendly_name: 'SathChalo staff' }]
    : state.incomplete ? [{ id: pendingFactor, factor_type: 'totp', status: 'unverified', friendly_name: 'SathChalo staff' }, { id: otherFactor, factor_type: 'totp', status: 'unverified', friendly_name: 'Other authenticator' }]
      : state.enrolled ? [{ id: activeFactor, factor_type: 'totp', status: 'unverified', friendly_name: 'SathChalo staff' }] : [];
  await mockProvider(page, {}, async (route) => {
    const request = route.request(), url = new URL(request.url());
    expect(request.method()).toBe('GET');
    if (url.pathname.endsWith('/staff_assignments')) {
      expect(url.searchParams.get('user_id')).toBe(`eq.${user.id}`);
      return route.fulfill({ headers: corsHeaders, json: state.assigned ? [{ id: 'assignment-demo', role: 'university_admin', university_id: university, campus_id: campus, expires_at: null }] : [] });
    }
    if (url.pathname.endsWith('/universities')) return route.fulfill({ headers: corsHeaders, json: [{ id: university, name: 'Demo University' }] });
    if (url.pathname.endsWith('/campuses')) return route.fulfill({ headers: corsHeaders, json: [{ id: campus, university_id: university, name: 'Demo Campus' }] });
    return route.abort('blockedbyclient');
  });
  await page.route('https://sathchalo-browser-test.supabase.co/auth/v1/user', async (route) => route.fulfill({ headers: corsHeaders, json: { ...user, factors: factors() } }));
  await page.route('https://sathchalo-browser-test.supabase.co/auth/v1/factors**', async (route) => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    if (url.pathname.endsWith('/factors') && request.method() === 'POST') {
      expect(request.postDataJSON()).toMatchObject({ factor_type: 'totp', friendly_name: 'SathChalo staff', issuer: 'SathChalo' });
      state.enrolled++; activeFactor = factor;
      return route.fulfill({ headers: corsHeaders, json: { id: factor, type: 'totp', totp: { secret, qr_code: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" fill="white"/><path d="M2 2H8V8H2Z" fill="black"/></svg>', uri: 'otpauth://totp/SathChalo:Synthetic?secret=' + secret } } });
    }
    if (request.method() === 'DELETE') {
      const id = url.pathname.split('/').at(-1)!;
      expect(id).toBe(pendingFactor); state.removed.push(id); state.incomplete = false;
      return route.fulfill({ headers: corsHeaders, json: { id } });
    }
    if (url.pathname.endsWith('/challenge')) {
      state.challenged++;
      return route.fulfill({ headers: corsHeaders, json: { id: 'synthetic-challenge', type: 'totp', expires_at: Math.floor(Date.now() / 1000) + 300 } });
    }
    if (url.pathname.endsWith('/verify')) {
      state.verifiedCalls++;
      expect(request.postDataJSON()).toMatchObject({ challenge_id: 'synthetic-challenge', code: '123456' });
      if (options.invalidCode) return route.fulfill({ status: 400, headers: corsHeaders, json: { code: 'mfa_verification_failed', msg: 'Invalid TOTP code' } });
      state.verified = true;
      const payload = { sub: user.id, role: 'authenticated', aal: 'aal2', exp: Math.floor(Date.now() / 1000) + 3600, amr: [{ method: 'mfa/totp', timestamp: Math.floor(Date.now() / 1000) }] };
      const jwt = `${Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${Buffer.from('synthetic-ui-signature').toString('base64url')}`;
      return route.fulfill({ headers: corsHeaders, json: { access_token: jwt, refresh_token: 'synthetic-refreshed-session', token_type: 'bearer', expires_in: 3600, user: { ...user, factors: factors() } } });
    }
    return route.abort('blockedbyclient');
  });
  return state;
}

test('metadata role labels cannot expose staff controls or enroll an authenticator without an assignment', async ({ page }) => {
  const state = await provider(page, { assigned: false });
  await signIn(page);
  await expect(page.getByText('Account signed in', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Staff workspace', exact: true })).toHaveCount(0);
  await page.goto('/staff');
  await expect(page.getByText('Sign in to continue', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Authenticator code', { exact: true })).toHaveCount(0);
  expect(state.enrolled).toBe(0); expect(state.challenged).toBe(0);
});

test('a revoked staff assignment is denied when opening the workspace before MFA setup', async ({ page }) => {
  const state = await provider(page);
  await signIn(page);
  const entry = page.getByRole('button', { name: 'Staff workspace', exact: true });
  await expect(entry).toBeVisible();
  state.assigned = false;
  await entry.click();
  await expect(page.getByText('Staff assignment required', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Set up authenticator', exact: true })).toHaveCount(0);
  expect(state.enrolled).toBe(0);
});

test('staff can enroll and confirm TOTP without storing or retaining setup material after verification', async ({ page }) => {
  const state = await provider(page);
  await signIn(page);
  await page.getByRole('button', { name: 'Staff workspace', exact: true }).click();
  await expect(page.getByText('One more step', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Set up authenticator', exact: true }).click();
  await expect(page.getByLabel('Private authenticator setup QR')).toBeVisible();
  const footerBounds = await page.getByRole('button', { name: 'Verify & enter workspace', exact: true }).boundingBox();
  expect(footerBounds!.y).toBeGreaterThanOrEqual(0);
  expect(footerBounds!.y + footerBounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect((await page.getByText('Confirm staff access', { exact: true }).boundingBox())!.y).toBeGreaterThanOrEqual(0);
  await page.screenshot({ path: 'test-results/staff-enrollment-light.png', animations: 'disabled' });
  await expect(page.getByText(secret.match(/.{1,4}/g)!.join(' '), { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Show setup key', exact: true }).click();
  await expect(page.getByText(secret.match(/.{1,4}/g)!.join(' '), { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Hide setup key', exact: true }).click();
  await page.getByLabel('Authenticator code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify & enter workspace', exact: true }).click();
  await expect(page.getByText('Authenticator verified', { exact: true })).toBeVisible();
  await expect(page.getByText('Demo Campus', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Private authenticator setup QR')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show setup key', exact: true })).toHaveCount(0);
  const persisted = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }));
  expect(persisted).not.toContain(secret); expect(persisted).not.toContain('synthetic-refreshed-session');
  expect(state.enrolled).toBe(1); expect(state.challenged).toBe(1); expect(state.verifiedCalls).toBe(1);
});

test('existing authenticator handles invalid codes and rechecks staff assignment before challenge', async ({ page }) => {
  const state = await provider(page, { verified: true, invalidCode: true });
  await signIn(page);
  await page.getByRole('button', { name: 'Staff workspace', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Verify & enter workspace', exact: true })).toBeDisabled();
  await page.screenshot({ path: 'test-results/staff-challenge-light.png', animations: 'disabled' });
  await page.getByLabel('Authenticator code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify & enter workspace', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('That code could not be verified');
  expect(state.verifiedCalls).toBe(1);
  state.assigned = false;
  await page.getByRole('button', { name: 'Verify & enter workspace', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('No active staff assignment');
  expect(state.challenged).toBe(1);
});

test('incomplete setup restart removes only the pending SathChalo factor and hides material on navigation', async ({ page }) => {
  const state = await provider(page, { incomplete: true });
  await signIn(page);
  await page.getByRole('button', { name: 'Staff workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Restart incomplete setup', exact: true }).click();
  await expect(page.getByLabel('Private authenticator setup QR')).toBeVisible();
  expect(state.removed).toEqual([pendingFactor]); expect(state.enrolled).toBe(1);
  await page.getByRole('button', { name: 'Need account recovery?', exact: true }).click();
  await expect(page.getByText('Account signed in', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Private authenticator setup QR')).toHaveCount(0);
});

test('staff challenge retains readable touch targets in a narrow dark layout', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await provider(page, { verified: true });
  await signIn(page);
  await page.getByRole('button', { name: 'Staff workspace', exact: true }).click();
  const input = page.getByLabel('Authenticator code', { exact: true });
  await expect(input).toBeVisible();
  await page.getByTestId('screen-staff-access').getByRole('button', { name: 'Appearance', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toBeHidden();
  await expect(page.getByTestId('screen-staff-access')).toHaveCSS('background-color', 'rgb(12, 28, 24)');
  await expect(input).toHaveCSS('font-size', '16px');
  const submit = page.getByRole('button', { name: 'Verify & enter workspace', exact: true });
  expect((await submit.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/staff-challenge-narrow-dark.png', animations: 'disabled' });
});
