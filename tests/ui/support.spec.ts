import { test, expect, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, signIn } from '../support/auth-provider';
import { staffProvider } from '../support/staff-provider';
const contact = { name: 'Synthetic university reviewer', email: 'reviewer@example.test', phone: '+92 42 1234567', location: 'Student affairs office', hours: 'Mon–Fri, 9 am–4 pm' };
async function support(page: Page, options: { empty?: boolean; fail?: boolean } = {}) {
  const state = { fail: !!options.fail };
  await mockProvider(page, {}, async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/get_my_verification_support')) return route.fulfill({ headers: corsHeaders, status: state.fail ? 503 : 200,
      json: state.fail ? { error: 'PRIVATE DATABASE DETAIL' } : { campusName: 'Demo Campus', universityName: 'Demo University', contacts: options.empty ? [] : [contact] } });
    return route.fulfill({ headers: corsHeaders, json: [] });
  });
  await signIn(page); await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Account support', exact: true }).click();
  return state;
}
test('verification support shows the campus reviewer work contact and opens an email rather than a parent page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 }); await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => { (window as unknown as { supportUrls: string[] }).supportUrls = []; window.open = (url) => { (window as unknown as { supportUrls: string[] }).supportUrls.push(String(url)); return null; }; });
  await support(page); await expect(page.getByText(contact.name, { exact: true })).toBeVisible();
  await expect(page.getByText(contact.email, { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'View university reviewer contact', exact: true }).click();
  await expect(page.getByText(contact.email, { exact: true })).toBeVisible();
  await expect(page.getByText(contact.phone, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Email reviewer', exact: true }).click();
  const urls = await page.evaluate(() => (window as unknown as { supportUrls: string[] }).supportUrls);
  expect(urls).toEqual(['mailto:reviewer%40example.test?subject=SathChalo%20verification%20support']);
  await expect(page).toHaveURL('/account-support');
  await expect(page.getByRole('button', { name: 'Call reviewer', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Student verification', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '.cache/ui/reviewer-contact-student-dark.png' });
});
test('an unpublished support contact is explained without fake staff names or dead contact buttons', async ({ page }) => {
  await support(page, { empty: true }); await expect(page.getByText('Your university team has not published a support contact yet.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Email reviewer', exact: true })).toHaveCount(0);
});
test('support loading errors stay private and an explicit reload restores the actual contact', async ({ page }) => {
  const state = await support(page, { fail: true });
  await expect(page.getByText('Support contacts could not be loaded.', { exact: true })).toBeVisible();
  await expect(page.getByText('PRIVATE DATABASE DETAIL', { exact: true })).toHaveCount(0);
  state.fail = false; await page.getByRole('button', { name: 'Reload contacts', exact: true }).click();
  await page.getByRole('button', { name: 'View university reviewer contact', exact: true }).click();
  await expect(page.getByText(contact.email, { exact: true })).toBeVisible();
});

async function reviewer(page: Page) {
  await staffProvider(page, { verified: true });
  const state = { contact: { assignmentId: '00000000-0000-4000-8000-000000000031', campusName: 'Demo Campus', universityName: 'Demo University', name: '', email: '', phone: '', location: '', hours: '', published: false }, writes: [] as Record<string, unknown>[], fail: false, denied: false };
  await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/staff-workflows', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    const input = route.request().postDataJSON();
    expect(input).not.toHaveProperty('actorId'); expect(input).not.toHaveProperty('mfa');
    if (state.denied) return route.fulfill({ headers: corsHeaders, status: 403, json: { error: 'PRIVATE' } });
    let result: unknown;
    if (input.operation === 'support') result = [state.contact];
    else {
      expect(input.operation).toBe('setSupport'); state.writes.push(input);
      if (state.fail) return route.abort('internetdisconnected');
      state.contact = { ...state.contact, ...input }; result = { saved: true };
    }
    return route.fulfill({ headers: { ...corsHeaders, date: new Date().toUTCString(), 'access-control-expose-headers': 'date' }, json: { result, expiresAt: new Date(Date.now() + 60000).toISOString() } });
  });
  await signIn(page); await page.getByRole('button', { name: 'Staff workspace', exact: true }).click();
  await page.getByLabel('Authenticator code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify & enter workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Reviewer contact', exact: true }).click();
  await expect(page.getByLabel('Office / reviewer name', { exact: true })).toBeVisible();
  return state;
}
test('assigned reviewer explicitly publishes official contact details and can hide them', async ({ page }) => {
  const state = await reviewer(page);
  await page.getByLabel('Office / reviewer name', { exact: true }).fill(contact.name);
  await page.getByLabel('Work email', { exact: true }).fill(contact.email);
  await page.getByRole('checkbox', { name: 'Publish these official work details to students at this campus', exact: true }).check();
  await page.getByRole('button', { name: 'Save contact', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Your support contact is now visible to students at this campus.');
  expect(state.writes).toHaveLength(1); expect(state.writes[0]).toMatchObject({ assignmentId: state.contact.assignmentId, published: true, email: contact.email });
  await page.getByRole('checkbox', { name: 'Publish these official work details to students at this campus', exact: true }).uncheck();
  await page.getByRole('button', { name: 'Save contact', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Your support contact is hidden.');
  expect(state.writes).toHaveLength(2);
});
test('uncertain contact publication blocks another write until reload and revoked access stays denied', async ({ page }) => {
  const state = await reviewer(page);
  await page.getByLabel('Office / reviewer name', { exact: true }).fill(contact.name);
  state.fail = true; await page.getByRole('button', { name: 'Save contact', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Reload the contact before trying again.');
  await expect(page.getByRole('button', { name: 'Save contact', exact: true })).toBeDisabled();
  expect(state.writes).toHaveLength(1); state.fail = false;
  await page.getByRole('button', { name: 'Reload contact', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Save contact', exact: true })).toBeEnabled();
  state.denied = true; await page.getByRole('button', { name: 'Reload contact', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm staff access', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save contact', exact: true })).toHaveCount(0);
});
