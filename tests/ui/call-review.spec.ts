import { expect, test } from '@playwright/test';

test('voice-call review centers the caller and keeps separated controls usable', async ({ page }) => {
  await page.goto('/design-review/voice-call');
  await expect(page.getByText('Design preview · no call connected', { exact: true })).toBeVisible({ timeout: 45000 });
  const screen = await page.getByTestId('screen-voice-call').boundingBox();
  const avatar = await page.getByTestId('caller-avatar').boundingBox();
  const name = await page.getByTestId('caller-name').boundingBox();
  expect(Math.abs(avatar!.x + avatar!.width / 2 - screen!.x - screen!.width / 2)).toBeLessThan(1);
  expect(Math.abs(name!.x + name!.width / 2 - screen!.x - screen!.width / 2)).toBeLessThan(1);
  await page.getByRole('button', { name: 'Mute microphone', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unmute microphone', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Turn on speaker', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Turn off speaker', exact: true })).toBeVisible();
  await page.screenshot({ path: '.cache/ui/voice-call-review.png' });
  await page.getByRole('button', { name: 'End preview', exact: true }).click();
  await expect(page).toHaveURL('/');
});
