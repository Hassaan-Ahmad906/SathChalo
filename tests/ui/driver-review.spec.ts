import { expect, test, type Page } from '@playwright/test';
import { corsHeaders, signIn } from '../support/auth-provider';
import { staffProvider } from '../support/staff-provider';

const requestId = '00000000-0000-4000-8000-000000000091', operationId = '00000000-0000-4000-8000-000000000092';
const row = { requestId, fullName: 'Synthetic Driver', studentNo: 'DEMO-DRIVER', campusName: 'Demo Campus', universityName: 'Demo University', submittedAt: '2026-12-05T00:00:00Z' };
const screen = (page: Page) => page.getByTestId('screen-staff-driver-review');
async function provider(page: Page, options: { empty?: boolean; denied?: boolean; expired?: boolean; shortLease?: boolean; uncertain?: boolean; changed?: boolean; missing?: boolean } = {}) {
  await staffProvider(page, { verified: true });
  const state = { reads: [] as string[], decisions: [] as Record<string, unknown>[], done: false, changedSnapshot: false, denied: !!options.denied, operationId };
  await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/driver-staff-verification', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ headers: corsHeaders, status: 204 });
    const input = request.postDataJSON(); expect(request.method()).toBe('POST'); expect(request.headers().authorization).toMatch(/^Bearer /);
    expect(input).not.toHaveProperty('reviewerId'); expect(input).not.toHaveProperty('mfaVerified'); expect(input).not.toHaveProperty('path');
    const headers = { ...corsHeaders, date: new Date().toUTCString(), 'access-control-expose-headers': 'date, x-preview-expires-at' }, expiresAt = Date.now() + (options.shortLease && input.operation === 'application' ? 1800 : 30000);
    if (input.operation === 'decision') {
      state.decisions.push(input);
      if (options.uncertain) return route.abort('internetdisconnected');
      if (options.changed) return route.fulfill({ headers, status: 409, json: { error: 'PRIVATE SQL DETAIL' } });
      state.done = true;
      return route.fulfill({ headers, json: { operationId: input.operationId, status: input.decision } });
    }
    state.reads.push(input.operation);
    if (state.denied) return route.fulfill({ headers, status: 403, json: { error: 'PRIVATE SCOPE DETAIL' } });
    if (input.operation === 'queue') return route.fulfill({ headers, json: { items: options.empty || state.done ? [] : [row], expiresAt } });
    expect(input.requestId).toBe(requestId);
    if (input.operation === 'application') return route.fulfill({ headers, json: { ...row, email: 'driver@example.test',
      details: { licenceNumber: 'SYNTHETIC-LICENCE-ONLY', licenceClass: 'Motor car', expiresOn: options.expired ? '2020-01-01' : '2099-06-30', plate: 'SYNTHETIC-PLATE-ONLY', consentAcceptedAt: '2026-12-05T00:00:00Z' },
      vehicle: { type: 'car', model: 'Demo Car', color: 'White', passengerCapacity: 3 },
      documentKinds: ['licence_front', 'licence_back', 'vehicle_registration', ...(options.missing ? [] : ['vehicle_photo'])], decisionOperationId: state.operationId, reviewVersion: (state.changedSnapshot ? 'b' : 'a').repeat(64), expiresAt } });
    expect(input.operation).toBe('document'); expect(input.kind).toBe('licence_front');
    return route.fulfill({ headers: { ...headers, 'content-type': 'image/png', 'x-preview-expires-at': String(expiresAt) }, body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64') });
  });
  return state;
}
async function workspace(page: Page) {
  await signIn(page); await page.getByRole('button', { name: 'Staff workspace', exact: true }).click();
  await page.getByLabel('Authenticator code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify & enter workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Review driver applications', exact: true }).click();
  await expect(screen(page)).toBeVisible();
}
async function open(page: Page) { await workspace(page); await screen(page).getByRole('button', { name: 'Review Synthetic Driver', exact: true }).click(); await expect(screen(page).getByText('Review driver eligibility', { exact: true })).toBeVisible(); }
async function checks(page: Page) {
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  for (const checkbox of await screen(page).getByRole('checkbox').all()) {
    if (!(await checkbox.getAttribute('aria-label'))?.includes('permitted by licence')) await checkbox.click();
  }
  await screen(page).getByRole('checkbox', { name: 'Car permitted by licence', exact: true }).check();
  await screen(page).getByRole('button', { name: /^Approved total occupants:/ }).click();
  await page.getByRole('radio', { name: '3 people, including driver', exact: true }).click();
}
async function reject(page: Page) {
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Request changes / reject', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Reason shown to driver: Choose', exact: true }).click();
  await page.getByRole('radio', { name: 'Upload clear photos of both licence sides.', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Send resubmission request', exact: true }).click();
}

test('driver queue denies signed-out/unscoped access and handles a genuinely empty queue', async ({ page }) => {
  test.setTimeout(60000);
  const state = await provider(page, { empty: true }); await workspace(page);
  await expect(screen(page).getByText("You're all caught up", { exact: true })).toBeVisible();
  state.denied = true; await screen(page).getByRole('button', { name: 'Refresh queue', exact: true }).click();
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(page.getByText('PRIVATE SCOPE DETAIL')).toHaveCount(0);
  await screen(page).getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Review driver applications', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByTestId('screen-portal-home')).toBeVisible();
  await page.goto('/staff/driver-review'); await expect(page.getByText('Sign in to continue', { exact: true })).toBeVisible();
});

test('driver private fields require deliberate reveal, documents stay in memory and background clears all data', async ({ page }) => {
  await provider(page); await open(page);
  await expect(screen(page).getByText('SYNTHETIC-LICENCE-ONLY', { exact: true })).toHaveCount(0);
  await screen(page).getByRole('button', { name: 'Inspect private driver details', exact: true }).click();
  await expect(screen(page).getByText('SYNTHETIC-LICENCE-ONLY', { exact: true })).toBeVisible();
  await expect(screen(page).getByText('SYNTHETIC-PLATE-ONLY', { exact: true })).toBeVisible();
  await screen(page).getByRole('button', { name: 'Open Driving licence · front', exact: true }).click();
  await expect(screen(page).getByRole('img', { name: 'Private verification document', exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/SYNTHETIC-LICENCE|SYNTHETIC-PLATE|data:image/);
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(screen(page).getByRole('img', { name: 'Private verification document', exact: true })).toHaveCount(0);
  await expect(screen(page).getByText('SYNTHETIC-LICENCE-ONLY', { exact: true })).toHaveCount(0);
});

test('driver approval requires six checks, permitted class, reviewed capacity and explicit confirmation', async ({ page }) => {
  const state = await provider(page); await open(page);
  await screen(page).getByRole('button', { name: 'Record review decision', exact: true }).click();
  await expect(screen(page).getByRole('button', { name: 'Approve driver & vehicle', exact: true })).toBeDisabled();
  await screen(page).getByRole('button', { name: 'Go back', exact: true }).click();
  await checks(page);
  await expect(screen(page).getByRole('button', { name: 'Approve driver & vehicle', exact: true })).toBeEnabled();
  await screen(page).getByRole('button', { name: 'Approve driver & vehicle', exact: true }).click();
  expect(state.decisions).toHaveLength(0);
  await expect(screen(page).getByText('Approve this driver and vehicle?', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/auth/driver-staff-confirm.png' });
  await screen(page).getByRole('button', { name: 'Confirm driver approval', exact: true }).click({ clickCount: 2 });
  await expect(screen(page).getByText('Driver and vehicle approved', { exact: true })).toBeVisible();
  expect(state.decisions).toHaveLength(1);
  expect(state.decisions[0]).toMatchObject({ operation: 'decision', requestId, operationId, decision: 'verified', approvedVehicleTypes: ['car'], approvedCapacity: 2 });
  expect(Object.keys(state.decisions[0]!.checks as object)).toHaveLength(6);
  await screen(page).getByRole('button', { name: 'Refresh queue', exact: true }).click();
  await expect(screen(page).getByText("You're all caught up", { exact: true })).toBeVisible();
});

test('driver rejection sends actionable guidance and does not change student approval fields', async ({ page }) => {
  const state = await provider(page); await open(page); await reject(page);
  await expect(screen(page).getByText('Resubmission requested', { exact: true })).toBeVisible();
  expect(state.decisions).toEqual([{ operation: 'decision', requestId, operationId, decision: 'rejected', checks: {}, reasonCode: 'unreadable_licence' }]);
});

for (const option of ['uncertain', 'changed'] as const) test(`${option} driver decisions clear private data and require queue reconciliation`, async ({ page }) => {
  const state = await provider(page, { [option]: true }); await open(page); await reject(page);
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(screen(page).getByText('SYNTHETIC-LICENCE-ONLY', { exact: true })).toHaveCount(0);
  await expect(screen(page).getByText('PRIVATE SQL DETAIL')).toHaveCount(0); expect(state.decisions).toHaveLength(1);
});

for (const option of ['expired', 'missing'] as const) test(`${option} driver evidence blocks approval but allows resubmission`, async ({ page }) => {
  const state = await provider(page, { [option]: true }); await open(page); await checks(page);
  await expect(screen(page).getByRole('button', { name: 'Approve driver & vehicle', exact: true })).toBeDisabled();
  await expect(screen(page).getByRole('button', { name: 'Request changes / reject', exact: true })).toBeEnabled(); expect(state.decisions).toHaveLength(0);
});

test('driver preview expiry clears open private fields', async ({ page }) => {
  const state = await provider(page, { shortLease: true }); await open(page);
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  expect(state.decisions).toHaveLength(0);
});

test('driver review choices survive expiry and only a fresh operation can be confirmed after resuming', async ({ page }) => {
  test.setTimeout(60000); await page.clock.install();
  const state = await provider(page); await open(page); await checks(page);
  await page.clock.fastForward(31000);
  await expect(screen(page).getByText('Driver review decision', { exact: true })).toBeVisible();
  await expect(screen(page).getByRole('checkbox').first()).toBeChecked();
  await expect(screen(page).getByRole('checkbox').first()).toBeDisabled();
  state.operationId = '00000000-0000-4000-8000-000000000093';
  await screen(page).getByRole('button', { name: 'Resume review', exact: true }).click();
  await expect(screen(page).getByRole('checkbox').first()).toBeEnabled();
  await expect(screen(page).getByRole('checkbox', { name: 'Car permitted by licence', exact: true })).toBeChecked();
  await expect(screen(page).getByRole('button', { name: 'Approved total occupants: 3 people, including driver', exact: true })).toBeVisible();
  await screen(page).getByRole('button', { name: 'Approve driver & vehicle', exact: true }).click();
  await screen(page).getByRole('button', { name: 'Confirm driver approval', exact: true }).click();
  await expect(screen(page).getByText('Driver and vehicle approved', { exact: true })).toBeVisible();
  expect(state.decisions).toHaveLength(1); expect(state.decisions[0]!.operationId).toBe(state.operationId);
});

test('revoked access during driver resume clears the draft and cannot restore old permissions', async ({ page }) => {
  test.setTimeout(60000); await page.clock.install();
  const state = await provider(page); await open(page); await checks(page);
  await page.clock.fastForward(31000); state.denied = true;
  await screen(page).getByRole('button', { name: 'Resume review', exact: true }).click();
  await expect(screen(page).getByRole('alert')).toContainText('Refresh staff access');
  await expect(screen(page).getByRole('button', { name: 'Resume review', exact: true })).toHaveCount(0);
  await expect(screen(page).getByRole('checkbox')).toHaveCount(0); expect(state.decisions).toHaveLength(0);
});

test('private driver image can be reauthorized in place after its bytes are cleared', async ({ page }) => {
  test.setTimeout(60000); await page.clock.install();
  const state = await provider(page); await open(page);
  await screen(page).getByRole('button', { name: 'Open Driving licence · front', exact: true }).click();
  const image = screen(page).getByRole('img', { name: 'Private verification document', exact: true });
  await expect(image).toBeVisible(); await page.clock.fastForward(31000);
  await expect(image).toHaveCount(0); await expect(screen(page).getByText('Secure document review', { exact: true })).toBeVisible();
  await screen(page).getByRole('button', { name: 'Resume review', exact: true }).click(); await expect(image).toBeVisible();
  expect(state.reads.filter(value => value === 'application')).toHaveLength(2);
  expect(state.reads.filter(value => value === 'document')).toHaveLength(2); expect(state.decisions).toHaveLength(0);
});

test('revoked driver review authorization clears revealed fields on the next private read', async ({ page }) => {
  const state = await provider(page); await open(page);
  await screen(page).getByRole('button', { name: 'Inspect private driver details', exact: true }).click();
  await expect(screen(page).getByText('SYNTHETIC-LICENCE-ONLY', { exact: true })).toBeVisible();
  state.denied = true;
  await screen(page).getByRole('button', { name: 'Open Driving licence · front', exact: true }).click();
  await expect(screen(page).getByText('Private view cleared', { exact: true })).toBeVisible();
  await expect(screen(page).getByText('SYNTHETIC-LICENCE-ONLY', { exact: true })).toHaveCount(0);
  await expect(screen(page).getByRole('img', { name: 'Private verification document', exact: true })).toHaveCount(0);
  expect(state.decisions).toHaveLength(0);
});

test('narrow dark driver review keeps the decision controls in reach and type readable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); await provider(page); await open(page);
  await screen(page).getByRole('button', { name: 'Appearance', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toBeHidden();
  await expect(screen(page)).toHaveCSS('background-color', 'rgb(12, 28, 24)');
  const button = screen(page).getByRole('button', { name: 'Record review decision', exact: true });
  await expect(button).toBeInViewport({ ratio: 1 }); expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/auth/driver-staff-narrow-dark.png' });
});
