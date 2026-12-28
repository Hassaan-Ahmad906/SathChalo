import { expect, type Page, test } from '@playwright/test';
import { corsHeaders, email, fakeJwt, mockProvider, signIn, user } from '../support/auth-provider';

const north = '00000000-0000-4000-8000-000000000011', south = '00000000-0000-4000-8000-000000000012';
const northCampus = '00000000-0000-4000-8000-000000000021', southCampus = '00000000-0000-4000-8000-000000000022';
const initialProfile = { id: user.id, university_id: north, campus_id: northCampus, full_name: 'Ayaan Demo', student_no: 'DEMO-024', verification_status: 'draft' };
async function mockProfile(page: Page, { status, empty = false, failLoad = false, failSave = false }:
  { status?: string; empty?: boolean; failLoad?: boolean; failSave?: boolean } = {}) {
  let profile = status ? { ...initialProfile, verification_status: status } : null;
  const writes: { method: string; body: Record<string, unknown> }[] = [];
  await mockProvider(page, {}, async (route) => {
    const request = route.request(), url = new URL(request.url()), table = url.pathname.split('/').at(-1);
    const headers = corsHeaders;
    expect(request.headers().authorization).toBe(`Bearer ${fakeJwt}`);
    if (table === 'staff_assignments') return route.fulfill({ headers, json: [] });
    if (failLoad) return route.fulfill({ status: 404, headers, json: { message: 'synthetic missing schema' } });
    if (table === 'universities') return route.fulfill({ headers, json: empty ? [] : [{ id: north, name: 'Demo North University' }, { id: south, name: 'Demo South University' }] });
    if (table === 'campuses') {
      const southSelected = url.searchParams.get('university_id') === `eq.${south}`;
      return route.fulfill({ headers, json: [{ id: southSelected ? southCampus : northCampus, university_id: southSelected ? south : north, name: 'Main Campus', city: southSelected ? 'Karachi' : 'Lahore' }] });
    }
    if (table === 'profiles') {
      if (request.method() === 'GET') {
        expect(url.searchParams.get('id')).toBe(`eq.${user.id}`);
        return route.fulfill({ headers, json: profile ? [profile] : [] });
      }
      const body = request.postDataJSON(); writes.push({ method: request.method(), body });
      expect(Object.keys(body).sort()).toEqual(request.method() === 'POST' ? ['campus_id','full_name','id','student_no','university_id'] : ['campus_id','full_name','student_no','university_id']);
      if (request.method() === 'POST') expect(body.id).toBe(user.id);
      else { expect(url.searchParams.get('id')).toBe(`eq.${user.id}`); expect(url.searchParams.get('verification_status')).toBe('in.(draft,rejected)'); }
      if (failSave) return route.fulfill({ status: 403, headers, json: { message: 'PRIVATE POLICY ERROR', code: '42501' } });
      profile = { ...initialProfile, ...body, verification_status: 'draft' };
      return route.fulfill({ status: request.method() === 'POST' ? 201 : 200, headers, json: profile });
    }
    return route.abort('blockedbyclient');
  });
  return writes;
}
async function openProfile(page: Page) {
  await signIn(page);
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await expect(page.getByTestId('screen-student-profile')).toBeVisible();
}
async function choose(page: Page, field: 'University' | 'Campus', label: string) {
  await page.getByRole('button', { name: new RegExp(`^${field}:`) }).click();
  await page.getByRole('radio', { name: label, exact: true }).click();
}

test('student can save and update only their draft; campus selection follows university', async ({ page }) => {
  const writes = await mockProfile(page);
  await openProfile(page);
  await expect(page.getByLabel('University email', { exact: true })).toHaveValue(email);
  await expect(page.getByLabel('University email', { exact: true })).not.toBeEditable();
  await page.getByLabel('Full legal name', { exact: true }).fill('Ayaan Demo');
  await page.getByLabel('Student / roll number', { exact: true }).fill('DEMO-024');
  await choose(page, 'University', 'Demo North University');
  await choose(page, 'Campus', 'Main Campus · Lahore');
  await choose(page, 'University', 'Demo South University');
  await expect(page.getByRole('button', { name: 'Save profile', exact: true })).toBeDisabled();
  await choose(page, 'Campus', 'Main Campus · Karachi');
  const save = page.getByRole('button', { name: 'Save profile', exact: true });
  expect((await save.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await save.click();
  await expect(page.getByRole('alert')).toHaveText('Profile saved. Private identity and document verification are still required.');
  expect(writes).toHaveLength(1); expect(writes[0]!.body.campus_id).toBe(southCampus);
  await page.getByLabel('Full legal name', { exact: true }).fill('Ayaan Demo Updated');
  await save.click(); await expect(page.getByRole('alert')).toContainText('Profile saved.');
  expect(writes).toHaveLength(2); expect(writes[1]!.method).toBe('PATCH');
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('Ayaan Demo');
  await page.screenshot({ path: 'test-results/auth/profile-saved.png' });
});
test('pending profile is read-only and offers no approval controls', async ({ page }) => {
  const writes = await mockProfile(page, { status: 'pending' });
  await openProfile(page);
  await expect(page.getByText('Awaiting university review', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Full legal name', { exact: true })).not.toBeEditable();
  await expect(page.getByRole('button', { name: 'Save profile', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^University:/ })).toBeDisabled();
  expect(writes).toHaveLength(0);
});
test('empty directory and unavailable schema do not invent campuses or verification', async ({ page }) => {
  await mockProfile(page, { empty: true }); await openProfile(page);
  await expect(page.getByText('University setup pending', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save profile', exact: true })).toBeDisabled();
  await mockProfile(page, { failLoad: true });
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await expect(page.getByText('Profile unavailable', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
});
test('rejected draft can be edited; server write denial is readable and private', async ({ page }) => {
  const writes = await mockProfile(page, { status: 'rejected', failSave: true }); await openProfile(page);
  await expect(page.getByLabel('Full legal name', { exact: true })).toBeEditable();
  await page.getByLabel('Full legal name', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByText('Enter your full legal name.', { exact: true })).toBeVisible(); expect(writes).toHaveLength(0);
  await page.getByLabel('Full legal name', { exact: true }).fill('Ayaan Demo Updated');
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Your profile could not be saved.');
  await expect(page.getByText('PRIVATE POLICY ERROR')).toHaveCount(0); expect(writes).toHaveLength(1);
});

test('narrow dark profile and searchable selection retain readable aligned controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await mockProfile(page); await openProfile(page);
  await page.getByRole('button', { name: /Appearance/ }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toHaveCount(0);
  const name = page.getByLabel('Full legal name', { exact: true });
  await expect(page.getByRole('progressbar', { name: 'Student verification', exact: true })).toHaveAttribute('aria-valuenow', '1');
  const progressLabel = page.getByText('Student verification', { exact: true });
  expect((await progressLabel.boundingBox())!.x).toBeCloseTo((await page.getByText('Full legal name', { exact: true }).boundingBox())!.x, 0);
  expect((await name.boundingBox())!.x).toBeCloseTo((await page.getByLabel('University email', { exact: true }).boundingBox())!.x, 0);
  await page.screenshot({ path: '.cache/ui/profile-progress-dark.png' });
  expect(await name.evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(15);
  expect((await name.boundingBox())!.x).toBeGreaterThanOrEqual(24);
  const university = page.getByRole('button', { name: /^University:/ });
  await university.click();
  await page.getByLabel('Search university', { exact: true }).fill('south');
  await expect(page.getByRole('radio', { name: 'Demo North University', exact: true })).toHaveCount(0);
  const option = page.getByRole('radio', { name: 'Demo South University', exact: true });
  await expect(option).toBeVisible();
  expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  const dialog = page.getByRole('dialog', { name: 'Choose university', exact: true });
  expect((await dialog.boundingBox())!.width).toBeLessThanOrEqual(320);
  await page.screenshot({ path: 'test-results/auth/profile-narrow-dark-selection.png' });
  await option.click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('university search accepts FAST and campus-city aliases but selects the exact official parent',async({page})=>{
 await mockProvider(page,{},async route=>{const name=new URL(route.request().url()).pathname.split('/').at(-1);return route.fulfill({headers:corsHeaders,json:name==='universities'?[{id:north,name:'National University of Computer & Emerging Sciences'},{id:south,name:'University of the Punjab'}]:name==='campuses'?[{id:northCampus,university_id:north,name:'Lahore campus',city:'Lahore'}]:[]});});
 await openProfile(page);await page.getByRole('button',{name:/^University:/}).click();await page.getByLabel('Search university',{exact:true}).fill('FAST Lahore');
 await expect(page.getByRole('radio',{name:'University of the Punjab',exact:true})).toHaveCount(0);await page.getByRole('radio',{name:'National University of Computer & Emerging Sciences',exact:true}).click();
 await expect(page.getByRole('button',{name:'University: National University of Computer & Emerging Sciences',exact:true})).toBeVisible();await page.getByRole('button',{name:/^Campus:/}).click();await expect(page.getByRole('radio',{name:'Lahore campus · Lahore',exact:true})).toBeVisible();
});
