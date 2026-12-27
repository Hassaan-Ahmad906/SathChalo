import { expect, test } from '@playwright/test';

test('account support is reachable and cannot update a password without sign-in', async ({ page }) => {
  // The first run may compile both route chunks; app authorization deadlines are unchanged.
  test.setTimeout(60000);
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Need account access?', exact: true }).click();
  await expect(page).toHaveURL('/account-support');
  await expect(page.getByText('Contact your university reviewer', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change temporary password', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('New password', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Return to sign in', exact: true }).click();
  await expect(page).toHaveURL('/sign-in');
});
