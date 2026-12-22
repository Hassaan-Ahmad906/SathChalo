import { expect, type Page, test } from '@playwright/test';
import jpeg from 'jpeg-js';
import { corsHeaders, fakeJwt, mockProvider, signIn, user } from '../support/auth-provider';

test.describe.configure({ timeout: 90000 });
const university = '00000000-0000-4000-8000-000000000011', campus = '00000000-0000-4000-8000-000000000021';
const requestId = '00000000-0000-4000-8000-000000000031';
const encoded = jpeg.encode({ width: 640, height: 420, data: new Uint8Array(640 * 420 * 4).fill(240) }, 85).data;
const uploadFile = { name: 'synthetic-pixels.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(encoded) };
const identity = { cnic: '0000000000000', phone: '03000000000', house: 'Synthetic House', street: 'Synthetic Street', area: 'Demo Area', city: 'Lahore' };
async function mockVerification(page: Page, { status = 'draft', loseResponse = false }: { status?: string; loseResponse?: boolean } = {}) {
  const state = { status, submissions: 0, reason: null as string | null, hasBack: false, backIncluded: false };
  await mockProvider(page, {}, async (route) => {
    const request = route.request(), url = new URL(request.url());
    expect(request.headers().authorization).toBe(`Bearer ${fakeJwt}`);
    if (url.pathname.endsWith('/staff_assignments')) return route.fulfill({ headers: corsHeaders, json: [] });
    if (url.pathname.endsWith('/universities')) return route.fulfill({ headers: corsHeaders, json: [{ id: university, name: 'Demo University' }] });
    if (url.pathname.endsWith('/campuses')) return route.fulfill({ headers: corsHeaders, json: [{ id: campus, university_id: university, name: 'Demo Campus', city: 'Lahore' }] });
    if (url.pathname.endsWith('/profiles')) {
      expect(request.method()).toBe('GET'); expect(url.searchParams.get('id')).toBe(`eq.${user.id}`);
      return route.fulfill({ headers: corsHeaders, json: [{ id: user.id, university_id: university, campus_id: campus, full_name: 'Ayaan Demo', student_no: 'DEMO-024', verification_status: state.status, review_reason: state.reason }] });
    }
    return route.abort('blockedbyclient');
  });
  // Registered last so it handles only the function path before the general provider fixture.
  await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/submit-student-verification', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    expect(request.method()).toBe('POST'); expect(request.headers().authorization).toBe(`Bearer ${fakeJwt}`);
    state.submissions++;
    const body = new Uint8Array(request.postDataBuffer() ?? []);
    // React Native narrows the global FormData declaration; Node's parser has the
    // standard read methods used by this server-side test fixture.
    const form = await new Response(body.buffer, { headers: { 'content-type': request.headers()['content-type']! } }).formData() as unknown as {
      get(name: string): unknown; has(name: string): boolean;
    };
    state.hasBack = form.get('studentCardHasBack') === 'true'; state.backIncluded = form.has('student_card_back');
    const data = JSON.parse(form.get('identity') as string);
    expect(data).toMatchObject({ cnic: identity.cnic, phone: identity.phone, consentAccepted: true, addressConfirmed: true, detailsAccurate: true });
    expect(data.address.line1).toBe('Synthetic House, Synthetic Street');
    expect(data).not.toHaveProperty('userId');
    for (const key of ['cnic_front', 'cnic_back', 'student_card_front', 'address_proof']) {
      const file = form.get(key) as File;
      expect(file.type).toBe('image/jpeg'); expect(file.size).toBeGreaterThan(0); expect(file.size).toBeLessThanOrEqual(500000);
    }
    state.status = 'pending';
    if (loseResponse) return route.abort('internetdisconnected');
    return route.fulfill({ status: 201, headers: corsHeaders, json: { requestId, status: 'pending' } });
  });
  return state;
}
async function openVerification(page: Page, pending = false) {
  await signIn(page);
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: pending ? 'View verification status' : 'Continue', exact: true }).click();
  await expect(page.getByTestId(pending ? 'screen-verification-status' : 'screen-private-verification')).toBeVisible();
}
async function fillIdentity(page: Page) {
  for (const [label, key] of [['CNIC number','cnic'], ['Mobile number','phone'], ['House / flat','house'], ['Street','street'], ['Area','area'], ['City','city']] as const) {
    await page.getByLabel(label, { exact: true }).fill(identity[key]);
  }
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
}
async function addPhoto(page: Page, label: string) {
  await page.getByRole('button', { name: `Add ${label}`, exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose photo', exact: true }).click();
  await (await chooser).setFiles(uploadFile);
  await expect(page.getByRole('button', { name: `View ${label}`, exact: true })).toBeVisible();
}
async function completeEvidence(page: Page, hasBack = true) {
  await addPhoto(page, 'CNIC · front'); await addPhoto(page, 'CNIC · back'); await addPhoto(page, 'Student card · front');
  if (hasBack) await addPhoto(page, 'Student card · back');
  else await page.getByRole('checkbox', { name: 'My student card has a reverse side', exact: true }).uncheck();
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('checkbox', { name: 'I currently live at my declared address.', exact: true }).check();
  await addPhoto(page, 'Supporting address evidence');
  if (!hasBack) {
    await page.getByRole('button', { name: 'No bill in your name?', exact: true }).click();
    await expect(page.getByText(/A signed university-authorized address confirmation/)).toBeVisible();
  }
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
}
async function consent(page: Page) {
  await page.getByRole('checkbox', { name: 'I confirm my details are accurate.', exact: true }).check();
  await page.getByRole('checkbox', { name: /^I consent to authorized university review/ }).check();
}

test('private details, all five photos and consent submit exactly once and remain pending', async ({ page }) => {
  const state = await mockVerification(page); await openVerification(page);
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Enter your 13-digit CNIC number.', { exact: true })).toBeVisible();
  await fillIdentity(page);
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Add both CNIC sides');
  await completeEvidence(page);
  const submit = page.getByRole('button', { name: 'Agree & submit for review', exact: true });
  await expect(submit).toBeDisabled(); await consent(page); await expect(submit).toBeEnabled();
  await page.getByRole('button', { name: 'Edit private details', exact: true }).click();
  await page.getByLabel('Area', { exact: true }).fill('Demo Area Updated');
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'I currently live at my declared address.', exact: true })).not.toBeChecked();
  await page.getByRole('checkbox', { name: 'I currently live at my declared address.', exact: true }).check();
  await page.getByTestId('screen-private-verification').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(submit).toBeDisabled(); await consent(page);
  await page.screenshot({ path: 'test-results/auth/verification-consent.png' });
  await submit.evaluate((node) => { (node as HTMLElement).click(); (node as HTMLElement).click(); });
  await expect(page.getByTestId('screen-verification-status')).toBeVisible();
  await expect(page.getByText('Review in progress', { exact: true })).toBeVisible();
  expect(state.submissions).toBe(1); expect(state.hasBack).toBe(true); expect(state.backIncluded).toBe(true);
  await expect(page.getByLabel('CNIC number', { exact: true })).toHaveCount(0);
  const stored = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }));
  expect(stored).not.toContain(identity.cnic); expect(stored).not.toContain(identity.house);
  await page.screenshot({ path: 'test-results/auth/verification-pending.png' });
  await page.getByRole('button', { name: 'Back to home', exact: true }).click();
  await expect(page.getByTestId('screen-portal-home')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Under review', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Requests', exact: true }).click();
  await page.getByRole('button', { name: 'View student request', exact: true }).click();
  await expect(page.getByTestId('screen-verification-status')).toBeVisible();
  expect(state.submissions).toBe(1);
});
test('a lost submission response requires refresh and never automatically uploads again', async ({ page }) => {
  const state = await mockVerification(page, { loseResponse: true }); await openVerification(page);
  await fillIdentity(page); await completeEvidence(page, false); await consent(page);
  await page.getByRole('button', { name: 'Agree & submit for review', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Submission could not be confirmed.');
  await expect(page.getByRole('button', { name: 'Agree & submit for review', exact: true })).toBeDisabled();
  expect(state.submissions).toBe(1); expect(state.backIncluded).toBe(false);
  await page.getByRole('button', { name: 'Refresh status', exact: true }).click();
  await expect(page.getByTestId('screen-verification-status')).toBeVisible(); expect(state.submissions).toBe(1);
});
test('review status can change to rejected and reopens an empty private draft', async ({ page }) => {
  const state = await mockVerification(page, { status: 'pending' }); await openVerification(page, true);
  await expect(page.getByTestId('screen-verification-status')).toBeVisible();
  await expect(page.getByLabel('CNIC number', { exact: true })).toHaveCount(0);
  state.status = 'rejected'; state.reason = 'Student card is unclear. Upload a new photo.';
  await page.getByRole('button', { name: 'Refresh status', exact: true }).click();
  await expect(page.getByText('Update your submission', { exact: true })).toBeVisible();
  await expect(page.getByText(state.reason, { exact: true })).toBeVisible();
  await expect(page.getByLabel('CNIC number', { exact: true })).toHaveValue(''); expect(state.submissions).toBe(0);
});
test('photo preview stays contained; removing and leaving clear the unsent draft', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await mockVerification(page); await openVerification(page); await fillIdentity(page);
  await addPhoto(page, 'CNIC · front');
  await page.getByRole('button', { name: 'View CNIC · front', exact: true }).click();
  const preview = page.getByRole('img', { name: 'Full private document photo', exact: true });
  await expect(preview).toBeVisible();
  await expect(page.getByRole('button', { name: 'Replace photo', exact: true })).toBeInViewport({ ratio: 1 });
  expect((await preview.boundingBox())!.width).toBeLessThanOrEqual(320);
  await page.screenshot({ path: 'test-results/auth/verification-photo-preview.png' });
  await page.getByRole('button', { name: 'Close private preview', exact: true }).click();
  await page.getByRole('button', { name: 'Remove CNIC · front', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add CNIC · front', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByTestId('screen-student-profile')).toBeVisible();
  await page.getByTestId('screen-student-profile').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByLabel('CNIC number', { exact: true })).toHaveValue('');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('an unauthenticated account cannot open private verification fields', async ({ page }) => {
  await mockProvider(page);
  await page.goto('/verification/complete');
  await expect(page.getByText('Sign in to continue', { exact: true })).toBeVisible();
  await expect(page.getByLabel('CNIC number', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Agree & submit for review', exact: true })).toHaveCount(0);
});
