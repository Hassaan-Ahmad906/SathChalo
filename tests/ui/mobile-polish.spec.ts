import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { mockProvider } from '../support/auth-provider';

for (const appearance of ['light', 'dark']) test(`${appearance} sign-in placeholders are smaller than labels with comfortable touch fields on a small phone`, async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 320, height: 740 }); await page.addInitScript(mode => localStorage.setItem('sathchalo-appearance-v1', mode), appearance); await mockProvider(page);
  await page.goto('/sign-in');
  const input = page.getByPlaceholder('Enter your email'); await expect(input).toBeVisible();
  await expect(page.getByPlaceholder('Enter your password')).toBeVisible();
  const metrics = await input.evaluate(el => ({ font: parseFloat(getComputedStyle(el).fontSize), height: el.getBoundingClientRect().height }));
  expect(metrics.font).toBe(14); expect(metrics.height).toBeGreaterThanOrEqual(48);
  expect(await page.getByText('Account email', { exact: true }).evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(metrics.font);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `.cache/polish-signin-${appearance}.png` });
});

test('browser video fits portrait and landscape frames and disposes only its own attachment', async ({ page }) => {
  await page.goto('/');
  const files = ['videoLayout', 'videoElements'].map(name => ts.transpileModule(readFileSync(`src/features/calls/${name}.ts`, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText);
  const result = await page.evaluate(async sources => {
    const geometry: Record<string, unknown> = {}, api: Record<string, (...args: any[]) => any> = {};
    new Function('exports', sources[0]!)(geometry); new Function('exports', 'require', sources[1]!)(api, () => geometry);
    const host = document.createElement('div'); host.style.position = 'relative'; document.body.append(host);
    const detached: HTMLMediaElement[] = [], unrelated = document.createElement('video');
    const track = { attach: (v: HTMLVideoElement) => v, detach: (v: HTMLMediaElement) => { detached.push(v); return [v]; } };
    const remote = api.attachVideo!(track, host, false, () => {}), local = api.attachVideo!(track, host, true, () => {});
    const outputs = [];
    for (const ratio of [9 / 16, 16 / 9]) {
      api.layoutVideos!(host, remote.video, local.video, { width: 345, height: 400 }, ratio, 9 / 16);
      const frame = host.getBoundingClientRect(), preview = local.video.getBoundingClientRect();
      outputs.push({ ratio: frame.width / frame.height, contained: preview.left >= frame.left && preview.right <= frame.right && preview.bottom <= frame.bottom, fit: remote.video.style.objectFit, muted: remote.video.muted });
    }
    remote.dispose(); local.dispose(); host.remove();
    return { outputs, detached: detached.length, unrelatedDetached: detached.includes(unrelated) };
  }, files);
  for (const [index, row] of result.outputs.entries()) { expect(row.ratio).toBeCloseTo(index ? 16 / 9 : 9 / 16, 2); expect(row.contained).toBe(true); expect(row.fit).toBe('contain'); expect(row.muted).toBe(true); }
  expect(result.detached).toBe(2); expect(result.unrelatedDetached).toBe(false);
});
