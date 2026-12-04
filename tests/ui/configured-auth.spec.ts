import { expect, test } from '@playwright/test';
import { email, fakeJwt, mockProvider, password, signIn } from '../support/auth-provider';

test('provisioned sign-in, password change and sign-out use the auth provider without granting student privileges', async ({ page }) => {
  const requests = await mockProvider(page);
  await signIn(page);
  await expect(page).toHaveURL('/home');
  await expect(page.getByTestId('screen-portal-home')).toBeVisible();
  await page.getByRole('tab', { name: 'Account', exact: true }).click();
  await page.getByRole('button', { name: 'Password & sign-in', exact: true }).click();
  await expect(page.getByText('Account signed in', { exact: true })).toBeVisible();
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
