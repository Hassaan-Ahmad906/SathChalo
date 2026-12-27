import { expect, test, type Page } from '@playwright/test';
import { corsHeaders, signIn } from '../support/auth-provider';
import { staffProvider } from '../support/staff-provider';

const requestId = '00000000-0000-4000-8000-000000000071', operationId = '00000000-0000-4000-8000-000000000072';
const cnic = '0000012345678';
const student = { requestId, fullName: 'Synthetic Applicant', studentNo: 'DEMO-42', campusName: 'Demo Campus', universityName: 'Demo University', submittedAt: '2026-12-04T00:00:00Z' };
async function reviewProvider(page: Page, options: { empty?: boolean; denied?: boolean; shortLease?: boolean; uncertain?: boolean; changed?: boolean; clockSkewMs?: number } = {}) {
  await staffProvider(page, { verified: true });
  const state = { reads: [] as string[], decisions: [] as Record<string, unknown>[], done: false, changedSnapshot: false, denied: !!options.denied, operationId };
  await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    expect(request.method()).toBe('POST'); expect(request.headers().authorization).toMatch(/^Bearer /);
    const input = request.postDataJSON();
    expect(input).not.toHaveProperty('reviewerId'); expect(input).not.toHaveProperty('mfaVerified'); expect(input).not.toHaveProperty('path');
    if (request.url().endsWith('review-student-verification')) {
      state.decisions.push(input);
      if (options.uncertain) return route.abort('internetdisconnected');
      if (options.changed) return route.fulfill({ status: 409, headers: corsHeaders, json: { error: 'PRIVATE SQL DETAIL' } });
      state.done = true;
      return route.fulfill({ headers: corsHeaders, json: { status: input.decision, operationId: input.operationId } });
    }
    const { operation } = input; state.reads.push(operation);
    const headers = { ...corsHeaders, 'cache-control': 'no-store, private', ...(options.clockSkewMs === undefined ? {} : { date: new Date(Date.now() + options.clockSkewMs).toUTCString(), 'access-control-expose-headers': 'date, x-preview-expires-at' }) };
    if (state.denied) return route.fulfill({ status: 403, headers, json: { error: 'PRIVATE DATABASE ERROR' } });
    const expiresAt = Date.now() + (options.clockSkewMs ?? 0) + (options.shortLease && operation === 'application' ? 1800 : 30000);
    if (operation === 'queue') return route.fulfill({ headers, json: { items: options.empty || state.done ? [] : [student], expiresAt } });
    expect(input.requestId).toBe(requestId);
    if (operation === 'application') return route.fulfill({ headers, json: { ...student, email: 'applicant@example.edu', decisionOperationId: state.operationId, reviewVersion: (state.changedSnapshot ? 'b' : 'a').repeat(64),
      identity: { cnic, phone: '+923000000000', address: { line1: 'Synthetic Residence', area: 'Demo Area', city: 'Lahore' }, studentCardHasBack: true, consentAcceptedAt: '2026-12-04T00:00:00Z' },
      documentKinds: ['cnic_front', 'cnic_back', 'student_card_front', 'student_card_back', 'address_proof'], expiresAt } });
    expect(operation).toBe('document'); expect(input.kind).toBe('cnic_front');
    return route.fulfill({ headers: { ...headers, 'content-type': 'image/png', 'access-control-expose-headers': 'date, x-preview-expires-at', 'x-preview-expires-at': String(expiresAt) },
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') });
  });
  return state;
}
async function workspace(page: Page) {
  await signIn(page);
  await page.getByRole('button', { name: 'Staff workspace', exact: true }).click();
  await page.getByLabel('Authenticator code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify & enter workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Review student applications', exact: true }).click();
  await expect(page.getByTestId('screen-staff-review')).toBeVisible();
}
const screen = (page: Page) => page.getByTestId('screen-staff-review');
async function openApplication(page: Page) {
  await workspace(page);
  await screen(page).getByRole('button', { name: 'Review Synthetic Applicant', exact: true }).click();
  await expect(screen(page).getByText('applicant@example.edu', { exact: true })).toBeVisible();
}
test('review calendar returns ISO dates without approving or bypassing evidence checks', async ({ page }) => {
  const state = await reviewProvider(page); await openApplication(page); await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await page.getByRole('button', { name: 'Open calendar for Verification valid through (YYYY-MM-DD)', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Calendar for Verification valid through (YYYY-MM-DD)', exact: true });
  await dialog.getByRole('button', { name: 'Choose month and year', exact: true }).click(); await dialog.getByRole('button', { name: 'Choose year', exact: true }).click();
  await dialog.getByRole('button', { name: '2099', exact: true }).click(); await dialog.getByRole('button', { name: 'Jun', exact: true }).click(); await dialog.getByRole('button', { name: /, 30 June 2099$/ }).click();
  await dialog.getByRole('button', { name: 'Select date', exact: true }).click(); await expect(screen(page).getByLabel('Verification valid through (YYYY-MM-DD)', { exact: true })).toHaveValue('2099-06-30');
  await expect(screen(page).getByRole('button', { name: 'Approve student verification', exact: true })).toBeDisabled(); expect(state.decisions).toHaveLength(0);
});
test('campus review queue handles empty, denied and signed-out entry without private data or raw errors', async ({ page }) => {
  await reviewProvider(page, { denied: true }); await workspace(page);
  await expect(screen(page).getByRole('alert')).toContainText('Refresh staff access');
  await expect(page.getByText('PRIVATE DATABASE ERROR')).toHaveCount(0);
  await page.goto('/staff/review');
  await expect(page.getByText('Sign in to continue', { exact: true })).toBeVisible();
});
test('empty authorized queue shows a useful state', async ({ page }) => {
  await reviewProvider(page, { empty: true }); await workspace(page);
  await expect(screen(page).getByText("You're all caught up", { exact: true })).toBeVisible();
});
test('private identity and document tolerate server clock skew, stay in memory and clear on background', async ({ page }) => {
  const state = await reviewProvider(page, { clockSkewMs: 5000 }); await openApplication(page);
  await expect(screen(page).getByText('00000-1234567-8', { exact: true })).toHaveCount(0);
  await screen(page).getByRole('button', { name: 'Inspect private identity', exact: true }).click();
  await expect(screen(page).getByText('00000-1234567-8', { exact: true })).toBeVisible();
  await screen(page).getByRole('button', { name: 'Open CNIC · front', exact: true }).click();
  const image = screen(page).getByRole('img', { name: 'Private verification document', exact: true });
  await expect(image).toBeVisible(); await expect(image).toHaveAttribute('src', /^data:image\/png;base64,/);
  await screen(page).getByRole('button', { name: 'Enlarge preview', exact: true }).click();
  await expect(screen(page).getByRole('button', { name: 'Fit preview', exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).not.toContain(cnic);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(image).toHaveCount(0); await expect(page.getByText('applicant@example.edu', { exact: true })).toHaveCount(0);
  expect(state.reads).toContain('document'); expect(state.decisions).toHaveLength(0);
});
test('expiry clears application identity and disables stale decisions', async ({ page }) => {
  const state = await reviewProvider(page, { shortLease: true }); await openApplication(page);
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(page.getByText('applicant@example.edu', { exact: true })).toHaveCount(0);
  await expect(screen(page).getByRole('button', { name: 'Record review decision', exact: true })).toHaveCount(0);
  expect(state.decisions).toHaveLength(0);
});

test('student review expiry keeps the current page and choices, then resumes with freshly authorized data', async ({ page }) => {
  test.setTimeout(60000); await page.clock.install();
  const state = await reviewProvider(page, { clockSkewMs: 0 }); await openApplication(page);
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  const first = screen(page).getByRole('checkbox').first(); await first.check();
  const date = screen(page).getByLabel('Verification valid through (YYYY-MM-DD)', { exact: true }); await date.fill('2099-06-30');
  await page.clock.fastForward(31000);
  await expect(screen(page).getByText('Student review decision', { exact: true })).toBeVisible();
  await expect(first).toBeChecked(); await expect(first).toBeDisabled(); await expect(date).toHaveValue('2099-06-30');
  await expect(page.getByText('applicant@example.edu', { exact: true })).toHaveCount(0);
  await screen(page).getByRole('button', { name: 'Resume review', exact: true }).click();
  await expect(first).toBeEnabled(); await expect(first).toBeChecked(); await expect(date).toHaveValue('2099-06-30');
  expect(state.reads.filter(value => value === 'application')).toHaveLength(2); expect(state.decisions).toHaveLength(0);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/2099-06-30|0000012345678|SYNTHETIC/);
});

test('changed student evidence resets saved checks after reauthorization rather than approving stale work', async ({ page }) => {
  test.setTimeout(60000); await page.clock.install();
  const state = await reviewProvider(page, { clockSkewMs: 0 }); await openApplication(page);
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await screen(page).getByRole('checkbox').first().check();
  await page.clock.fastForward(31000); state.changedSnapshot = true;
  await screen(page).getByRole('button', { name: 'Resume review', exact: true }).click();
  await expect(screen(page).getByRole('alert')).toHaveText('The application changed. Check the evidence again before deciding.');
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await expect(screen(page).getByRole('checkbox').first()).not.toBeChecked();
  await expect(screen(page).getByRole('button', { name: 'Approve student verification', exact: true })).toBeDisabled(); expect(state.decisions).toHaveLength(0);
});
test('a revoked campus authorization clears already-open identity when the next private read is denied', async ({ page }) => {
  const state = await reviewProvider(page); await openApplication(page);
  await screen(page).getByRole('button', { name: 'Inspect private identity', exact: true }).click();
  await expect(screen(page).getByText('00000-1234567-8', { exact: true })).toBeVisible();
  state.denied = true;
  await screen(page).getByRole('button', { name: 'Open CNIC · front', exact: true }).click();
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(page.getByText('00000-1234567-8', { exact: true })).toHaveCount(0);
  await expect(page.getByText('applicant@example.edu', { exact: true })).toHaveCount(0);
  expect(state.decisions).toHaveLength(0);
});
test('approval requires all checks, a valid date and explicit confirmation, then refreshes the queue', async ({ page }) => {
  const state = await reviewProvider(page); await openApplication(page);
  await page.screenshot({ path: 'test-results/staff-review-application-light.png', animations: 'disabled' });
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  const approve = screen(page).getByRole('button', { name: 'Approve student verification', exact: true });
  await expect(approve).toBeDisabled();
  for (const checkbox of await screen(page).getByRole('checkbox').all()) await checkbox.click();
  const date = screen(page).getByLabel('Verification valid through (YYYY-MM-DD)', { exact: true });
  await date.fill('2027-02-30'); await expect(approve).toBeDisabled();
  await date.fill('2027-06-30'); await expect(approve).toBeEnabled();
  await screen(page).getByTestId('screen-staff-review-content').evaluate((element) => { element.scrollTop = 0; });
  await page.screenshot({ path: 'test-results/staff-review-decision-light.png', animations: 'disabled' });
  await approve.click(); expect(state.decisions).toHaveLength(0);
  await expect(screen(page).getByText('Grant student access to this account?', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/staff-review-confirm-light.png', animations: 'disabled' });
  await screen(page).getByRole('button', { name: 'Confirm student approval', exact: true }).click({ clickCount: 2 });
  await expect(screen(page).getByText('Student verification approved', { exact: true })).toBeVisible();
  expect(state.decisions).toHaveLength(1);
  expect(state.decisions[0]).toMatchObject({ operationId, requestId, decision: 'verified', cardBackRequired: true, validUntil: '2027-06-30T18:59:59.000Z' });
  await screen(page).getByRole('button', { name: 'Refresh queue', exact: true }).click();
  await expect(screen(page).getByText("You're all caught up", { exact: true })).toBeVisible();
});
test('rejection uses actionable allowlisted guidance without an automatic retry', async ({ page }) => {
  const state = await reviewProvider(page); await openApplication(page);
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Request changes / reject', exact: true }).click();
  await expect(screen(page).getByRole('button', { name: 'Send resubmission request', exact: true })).toBeDisabled();
  await screen(page).getByRole('button', { name: 'Reason shown to student: Choose', exact: true }).click();
  await page.getByRole('radio', { name: 'Upload clear, readable document photos.', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Send resubmission request', exact: true }).click();
  await expect(screen(page).getByText('Resubmission requested', { exact: true })).toBeVisible();
  expect(state.decisions).toEqual([{ requestId, operationId, decision: 'rejected', reasonCode: 'unreadable_evidence', checks: {} }]);
});
for (const option of ['uncertain', 'changed'] as const) test(`${option} decision clears private data and requires reconciliation`, async ({ page }) => {
  const state = await reviewProvider(page, { [option]: true }); await openApplication(page);
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Request changes / reject', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Reason shown to student: Choose', exact: true }).click();
  await page.getByRole('radio', { name: 'Provide a current student card.', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Send resubmission request', exact: true }).click();
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(page.getByText('Student verification approved', { exact: true })).toHaveCount(0);
  await expect(page.getByText('applicant@example.edu', { exact: true })).toHaveCount(0);
  expect(state.decisions).toHaveLength(1);
});

test('repeated background events after an uncertain decision keep reconciliation available', async ({ page }) => {
  test.setTimeout(60000);
  const state = await reviewProvider(page, { uncertain: true }); await openApplication(page);
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Request changes / reject', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Reason shown to student: Choose', exact: true }).click();
  await page.getByRole('radio', { name: 'Upload clear, readable document photos.', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Send resubmission request', exact: true }).click();
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pagehide')); });
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toHaveCount(1);
  await expect(screen(page).getByRole('button', { name: 'Refresh queue', exact: true })).toBeEnabled();
  await expect(screen(page).getByRole('button', { name: 'Resume review', exact: true })).toHaveCount(0); expect(state.decisions).toHaveLength(1);
});
test('narrow dark review keeps readable copy, centered touch targets and no page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await reviewProvider(page); await openApplication(page);
  await screen(page).getByRole('button', { name: 'Appearance', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toBeHidden();
  await expect(screen(page)).toHaveCSS('background-color', 'rgb(7, 14, 12)');
  expect((await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/staff-review-narrow-dark.png', animations: 'disabled' });
});
