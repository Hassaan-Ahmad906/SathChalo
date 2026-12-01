import { expect, test } from '@playwright/test';

test('account support is reachable and cannot update a password without sign-in', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Need account access?', exact: true }).click();
  await expect(page).toHaveURL('/account-support');
  await expect(page.getByText('Contact your university reviewer', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Change temporary password', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Sign in with your temporary password before changing it.');
  await page.getByRole('button', { name: 'Return to sign in', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
});
