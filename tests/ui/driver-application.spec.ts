import { expect, test, type Page } from '@playwright/test';
import jpeg from 'jpeg-js';
import { corsHeaders, fakeJwt, mockProvider, signIn, user } from '../support/auth-provider';

test.describe.configure({ timeout: 90000 });
const vehicleId = '00000000-0000-4000-8000-000000000081', requestId = '00000000-0000-4000-8000-000000000082';
const encoded = jpeg.encode({ width: 640, height: 420, data: new Uint8Array(640 * 420 * 4).fill(240) }, 85).data;
const uploadFile = { name: 'synthetic-driver-pixels.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(encoded) };
const consent = 'I confirm this licence belongs to me, I am authorized to use this vehicle, and all details and photos are accurate. I consent to university review.';
const docNames = ['Driving licence · front', 'Driving licence · back', 'Registration evidence', 'Vehicle photo'];

async function provider(page: Page, options: { student?: string; status?: string; lost?: boolean; denyMetadata?: boolean; eligible?: boolean; failed?: boolean } = {}) {
  const state = { status: options.status ?? null, writes: [] as { name: string; args: Record<string, unknown> }[], uploads: 0, failed: !!options.failed };
  await mockProvider(page, {}, async (route) => {
    const request = route.request(), url = new URL(request.url()), table = url.pathname.split('/').at(-1)!;
    expect(request.headers().authorization).toBe(`Bearer ${fakeJwt}`);
    if (url.pathname.includes('/rpc/')) {
      expect(request.method()).toBe('POST');
      const args = request.postDataJSON();
      if (table === 'get_my_driver_eligibility') return route.fulfill({ headers: corsHeaders, json: options.eligible !== false });
      state.writes.push({ name: table, args });
      expect(JSON.stringify(args)).not.toMatch(/SYNTHETIC-LICENCE|SYNTHETIC-PLATE|verified_by|university_id|p_user_id|status/);
      if (options.denyMetadata) return route.fulfill({ headers: corsHeaders, status: 403, json: { message: 'PRIVATE SQL DETAIL' } });
      if (table === 'save_driver_draft') { expect(args).toEqual({ p_licence_class: 'Motor car', p_expires_on: '2099-06-30' }); state.status = 'draft'; return route.fulfill({ headers: corsHeaders, json: user.id }); }
      expect(table).toBe('save_vehicle_draft'); expect(args.p_passenger_capacity).toBe(3);
      return route.fulfill({ headers: corsHeaders, json: vehicleId });
    }
    expect(request.method()).toBe('GET');
    if (table === 'staff_assignments') return route.fulfill({ headers: corsHeaders, json: [] });
    if (table === 'profiles') return route.fulfill({ headers: corsHeaders, json: [{ full_name: 'Ayaan Demo', verification_status: options.student ?? 'verified', verification_valid_until: '2099-12-31T00:00:00Z' }] });
    if (state.failed) return route.fulfill({ headers: corsHeaders, status: 503, json: { message: 'PRIVATE LOAD DETAIL' } });
    if (table === 'driver_credentials' || table === 'driver_verification_requests') expect(url.searchParams.get('user_id')).toBe(`eq.${user.id}`);
    if (table === 'driver_credentials') return route.fulfill({ headers: corsHeaders, json: state.status ? [{ licence_class: 'Motor car', expires_on: '2099-06-30', status: state.status, approved_vehicle_types: state.status === 'verified' ? ['car'] : [] }] : [] });
    if (table === 'vehicles') { expect(url.searchParams.get('driver_id')).toBe(`eq.${user.id}`); return route.fulfill({ headers: corsHeaders, json: state.status ? [{ id: vehicleId, vehicle_type: 'car', model: 'Demo Car', color: 'White', passenger_capacity: 3, status: state.status }] : [] }); }
    if (table === 'driver_verification_requests') return route.fulfill({ headers: corsHeaders, json: ['pending', 'rejected', 'verified'].includes(state.status ?? '') ? [{ id: requestId, vehicle_id: vehicleId, status: state.status, review_reason: state.status === 'rejected' ? 'Upload readable registration evidence.' : null }] : [] });
    return route.abort('blockedbyclient');
  });
  await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/submit-driver-verification', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    state.uploads++;
    const bytes = new Uint8Array(request.postDataBuffer() ?? []);
    const form = await new Response(bytes.buffer, { headers: { 'content-type': request.headers()['content-type']! } }).formData() as unknown as { get(name: string): unknown; keys(): IterableIterator<string> };
    expect([...form.keys()].sort()).toEqual(['details', 'vehicleId', 'licence_front', 'licence_back', 'vehicle_registration', 'vehicle_photo'].sort());
    expect(form.get('vehicleId')).toBe(vehicleId);
    expect(JSON.parse(form.get('details') as string)).toEqual({ licenceNumber: 'SYNTHETIC-LICENCE', licenceClass: 'Motor car', expiresOn: '2099-06-30', plate: 'SYNTHETIC-PLATE', consentAccepted: true, detailsAccurate: true, licenceBelongsToMe: true, vehicleUseAuthorized: true });
    for (const name of ['licence_front', 'licence_back', 'vehicle_registration', 'vehicle_photo']) { const file = form.get(name) as File; expect(file.type).toBe('image/jpeg'); expect(file.size).toBeGreaterThan(0); expect(file.size).toBeLessThanOrEqual(500000); }
    state.status = 'pending';
    if (options.lost) return route.abort('internetdisconnected');
    return route.fulfill({ headers: corsHeaders, status: 201, json: { requestId, status: 'pending' } });
  });
  return state;
}
async function open(page: Page) {
  await signIn(page);
  await page.getByRole('tab', { name: 'Requests', exact: true }).click();
  await page.getByRole('button', { name: 'Become a driver', exact: true }).click();
  await expect(page.getByTestId('screen-driver-application')).toBeVisible();
}
async function photo(page: Page, label: string) {
  await page.getByRole('button', { name: `Add ${label}`, exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose photo', exact: true }).click();
  await (await chooser).setFiles(uploadFile);
  await expect(page.getByRole('button', { name: `View ${label}`, exact: true })).toBeVisible();
}
async function fill(page: Page) {
  await page.getByRole('button', { name: /^(Apply to drive|Update driver application)$/ }).click();
  await page.getByLabel('Licence number', { exact: true }).fill('SYNTHETIC-LICENCE');
  await page.getByLabel('Expiry date', { exact: true }).fill('30/06/2099');
  await page.getByLabel('Permitted vehicle class', { exact: true }).fill('Motor car');
  await photo(page, docNames[0]!); await photo(page, docNames[1]!);
  await page.getByRole('button', { name: 'Continue to vehicle', exact: true }).click();
  await page.getByLabel('Make & model', { exact: true }).fill('Demo Car');
  await page.getByLabel('Color', { exact: true }).fill('White');
  await page.getByLabel('Registration plate', { exact: true }).fill('SYNTHETIC-PLATE');
  await page.getByRole('button', { name: /^Total occupants:/ }).click();
  await page.getByRole('radio', { name: '4 people, including driver', exact: true }).click();
  await photo(page, docNames[2]!); await photo(page, docNames[3]!);
  await page.getByRole('button', { name: 'Review application', exact: true }).click();
}

test('licence expiry calendar chooses a future date without submitting an application', async ({ page }) => {
  const state = await provider(page); await open(page); await page.getByRole('button', { name: 'Apply to drive', exact: true }).click();
  await page.getByRole('button', { name: 'Open calendar for Expiry date', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Calendar for Expiry date', exact: true });
  await dialog.getByRole('button', { name: 'Choose month and year', exact: true }).click(); await dialog.getByRole('button', { name: 'Choose year', exact: true }).click();
  await dialog.getByRole('button', { name: '2099', exact: true }).click(); await dialog.getByRole('button', { name: 'Jun', exact: true }).click(); await dialog.getByRole('button', { name: /, 30 June 2099$/ }).click();
  await dialog.getByRole('button', { name: 'Select date', exact: true }).click(); await expect(page.getByLabel('Expiry date', { exact: true })).toHaveValue('30/06/2099'); expect(state.writes).toHaveLength(0); expect(state.uploads).toBe(0);
});

test('unapproved students can explore driver requirements and return Home without metadata writes', async ({ page }) => {
  const state = await provider(page, { student: 'pending' }); await open(page);
  await expect(page.getByText('Student approval comes first', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Licence number', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to home', exact: true }).click();
  await expect(page.getByTestId('screen-portal-home')).toBeVisible(); expect(state.writes).toHaveLength(0);
});

test('driver application submits four processed photos exactly once and returns to self-paced status', async ({ page }) => {
  const state = await provider(page); await open(page); await fill(page);
  const submit = page.getByRole('button', { name: 'Submit driver application', exact: true }); await expect(submit).toBeDisabled();
  await page.getByRole('checkbox', { name: consent, exact: true }).check();
  await page.screenshot({ path: 'test-results/auth/driver-review.png' });
  await submit.evaluate(node => { (node as HTMLElement).click(); (node as HTMLElement).click(); });
  await expect(page.getByText('Your application is under review', { exact: true })).toBeVisible();
  expect(state.uploads).toBe(1); expect(state.writes).toHaveLength(2);
  await expect(page.getByLabel('Licence number', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/SYNTHETIC-LICENCE|SYNTHETIC-PLATE|blob:/);
  await page.getByRole('button', { name: 'Back to home', exact: true }).click(); await expect(page.getByTestId('screen-portal-home')).toBeVisible();
});

test('invalid dates and missing evidence stop progression before any server write', async ({ page }) => {
  const state = await provider(page); await open(page); await page.getByRole('button', { name: 'Apply to drive', exact: true }).click();
  await page.getByLabel('Licence number', { exact: true }).fill('SYNTHETIC-LICENCE');
  await page.getByLabel('Expiry date', { exact: true }).fill('31/02/2099');
  await page.getByLabel('Permitted vehicle class', { exact: true }).fill('Motor car');
  await page.getByRole('button', { name: 'Continue to vehicle', exact: true }).click();
  await expect(page.getByText('Enter a valid, unexpired date as DD/MM/YYYY.', { exact: true })).toBeVisible();
  await page.getByLabel('Expiry date', { exact: true }).fill('30/06/2099');
  await page.getByRole('button', { name: 'Continue to vehicle', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Add both required photos before continuing.'); expect(state.writes).toHaveLength(0);
});

test('lost upload response requires refresh; it never retries automatically or keeps private photos', async ({ page }) => {
  const state = await provider(page, { lost: true }); await open(page); await fill(page);
  await page.getByRole('checkbox', { name: consent, exact: true }).check();
  await page.getByRole('button', { name: 'Submit driver application', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Submission could not be confirmed.');
  await expect(page.getByRole('button', { name: /^(Apply to drive|Continue driver application)$/ })).toHaveCount(0);
  expect(state.uploads).toBe(1);
  await page.getByRole('button', { name: 'Refresh driver status', exact: true }).click();
  await expect(page.getByText('Your application is under review', { exact: true })).toBeVisible(); expect(state.uploads).toBe(1);
});

test('server metadata denial is private and never reaches the upload endpoint', async ({ page }) => {
  const state = await provider(page, { denyMetadata: true }); await open(page); await fill(page);
  await page.getByRole('checkbox', { name: consent, exact: true }).check();
  await page.getByRole('button', { name: 'Submit driver application', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Refresh driver status');
  await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0); expect(state.uploads).toBe(0); expect(state.writes).toHaveLength(1);
});

test('pending, rejected and approved status refresh without self-approval controls', async ({ page }) => {
  const state = await provider(page, { status: 'pending' }); await open(page);
  await expect(page.getByRole('button', { name: 'Apply to drive', exact: true })).toHaveCount(0);
  state.status = 'rejected'; await page.getByRole('button', { name: 'Refresh driver status', exact: true }).click();
  await expect(page.getByText('Upload readable registration evidence.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Update driver application', exact: true }).click();
  await expect(page.getByLabel('Licence number', { exact: true })).toHaveValue('');
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await page.getByRole('button', { name: 'Become a driver', exact: true }).click();
  state.status = 'verified'; await page.getByRole('button', { name: 'Refresh driver status', exact: true }).click();
  await expect(page.getByText('Driver approved', { exact: true })).toBeVisible(); expect(state.writes).toHaveLength(0);
});

test('narrow dark preview fits, removed photos and background drafts are cleared', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const state = await provider(page); await open(page); await page.getByRole('button', { name: 'Apply to drive', exact: true }).click();
  await page.getByLabel('Licence number', { exact: true }).fill('SYNTHETIC-LICENCE'); await photo(page, docNames[0]!);
  await page.getByRole('button', { name: `View ${docNames[0]}`, exact: true }).click();
  const image = page.getByRole('img', { name: 'Full private document photo', exact: true });
  await expect(image).toBeVisible();
  expect((await image.boundingBox())!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await image.evaluate(node => [...(node.parentElement?.querySelectorAll('*') ?? [])].some(part => getComputedStyle(part).objectFit === 'contain' || getComputedStyle(part).backgroundSize === 'contain'))).toBe(true);
  await page.getByRole('button', { name: 'Close private preview', exact: true }).click();
  await page.getByRole('button', { name: `Remove ${docNames[0]}`, exact: true }).click();
  await expect(page.getByRole('button', { name: `Add ${docNames[0]}`, exact: true })).toBeVisible();
  await page.getByTestId('screen-driver-application').getByRole('button', { name: 'Appearance', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  const next = page.getByRole('button', { name: 'Continue to vehicle', exact: true });
  await expect(next).toBeInViewport({ ratio: 1 }); expect((await next.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await page.screenshot({ path: 'test-results/auth/driver-licence-narrow-dark.png' });
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.getByLabel('Licence number', { exact: true })).toHaveCount(0);
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.getByRole('button', { name: 'Apply to drive', exact: true }).click();
  await expect(page.getByLabel('Licence number', { exact: true })).toHaveValue(''); expect(state.writes).toHaveLength(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('unavailable driver reads and denied current eligibility do not invent an approval', async ({ page }) => {
  const state = await provider(page, { status: 'verified', eligible: false, failed: true }); await open(page);
  await expect(page.getByText('Driver status unavailable', { exact: true })).toBeVisible();
  await expect(page.getByText('PRIVATE LOAD DETAIL')).toHaveCount(0);
  state.failed = false; await page.getByRole('button', { name: 'Refresh driver status', exact: true }).click();
  await expect(page.getByText('Driver approval needs attention', { exact: true })).toBeVisible();
  await expect(page.getByText('Driver approved', { exact: true })).toHaveCount(0);
});

test('revoked driver access offers university contact without a misleading reapplication action',async({page})=>{
 await provider(page,{status:'revoked'});await open(page);await expect(page.getByText('Driver access needs review',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Contact university team',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Apply to drive',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Update driver application',exact:true})).toHaveCount(0);
});
