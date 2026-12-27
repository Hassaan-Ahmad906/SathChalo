import { expect, test, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, signIn, user } from '../support/auth-provider';
const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
async function provider(page: Page) {
  const state = { revision: '1', present: false, denied: false, reads: 0, acknowledgments: [] as Record<string, unknown>[] };
  const hints = new Set<() => void>();
  await page.routeWebSocket('wss://sathchalo-browser-test.supabase.co/**', ws => {
    let topic = '', join: unknown;
    const hint = () => { if (topic) ws.send(JSON.stringify([join, null, topic, 'broadcast', { event: 'refresh', payload: {}, type: 'broadcast' }])); };
    hints.add(hint); ws.onClose(() => hints.delete(hint));
    ws.onMessage(raw => { if (typeof raw !== 'string') return; const [jr, ref, name, event, payload] = JSON.parse(raw);
      if (event === 'phx_join') { expect(payload.config.private).toBe(true); expect(name).toBe('realtime:sathchalo:user:' + user.id); topic = name; join = jr; }
      if (['phx_join', 'phx_leave', 'heartbeat'].includes(event)) ws.send(JSON.stringify([jr, ref, name, 'phx_reply', { status: 'ok', response: {} }]));
    });
  });
  await mockProvider(page, { notifications: true }, async route => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1)!;
    const reply = (json: unknown, status = 200) => route.fulfill({ headers: corsHeaders, json, status });
    if (name === 'profiles') return reply([{ full_name: 'Demo Student', verification_status: 'verified', verification_valid_until: '2099-01-01T00:00:00Z' }]);
    if (name === 'staff_assignments') return reply([]);
    if (name === 'list_my_notifications') {
      state.reads++;
      return state.denied ? reply({ code: '42501', message: 'PRIVATE PROVIDER DETAIL' }, 403) : reply({ items: state.present ? [{ id: id(801), type: 'message_received', bookingId: id(61), rideId: id(41), createdAt: new Date().toISOString(), readAt: null, revision: state.revision, body: 'SECRET MESSAGE BODY' }] : [], unread: state.present ? 1 : 0, hasMore: false });
    }
    if (name === 'read_notification') { const args = route.request().postDataJSON(); state.acknowledgments.push(args); return reply({ id: args.p_notification_id, read: true, changed: false }); }
    if (name === 'list_chat_messages') return reply({ context: { bookingId: id(61), rideId: id(41), origin: 'Library', destination: 'Campus', role: 'passenger', displayName: 'Demo Driver', canSend: false, blockedByYou: false, blocked: false, reason: 'closed', lastSeq: '0', readSeq: '0', unread: 0, lastBody: null, lastAt: null }, messages: [], hasMore: false });
    throw Error('Unexpected activity alert RPC: ' + name);
  });
  return { state, hint: () => hints.forEach(hint => hint()) };
}
test('new foreground message opens its authorized conversation using the exact revision without leaking content', async ({ page }) => {
  test.setTimeout(60000);
  const p = await provider(page); await signIn(page); await expect(page.getByRole('button', { name: 'Find a ride', exact: true })).toBeVisible(); await expect.poll(() => p.state.reads).toBeGreaterThan(0);
  p.state.present = true; p.hint();
  const banner = page.getByRole('button', { name: 'Open new message', exact: true }); await expect(banner).toBeVisible();
  await expect(page.getByText('SECRET MESSAGE BODY')).toHaveCount(0);
  await page.screenshot({ path: '.cache/polish-message-banner.png' });
  expect(await banner.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(48);
  await banner.click(); await expect(page.getByText('Demo Driver', { exact: true })).toBeVisible();
  expect(p.state.acknowledgments).toEqual([{ p_notification_id: id(801), p_revision: '1' }]);
  p.state.revision = '2'; p.hint(); await page.waitForTimeout(2300); await expect(banner).toHaveCount(0);
});
test('initial inbox stays silent, repeated hints do not replay a banner and revocation clears it', async ({ page }) => {
  test.setTimeout(60000);
  const p = await provider(page); p.state.present = true; await signIn(page); await expect(page.getByRole('button', { name: 'Find a ride', exact: true })).toBeVisible(); await expect.poll(() => p.state.reads).toBeGreaterThan(0);
  const banner = page.getByRole('button', { name: 'Open new message', exact: true }); await expect(banner).toHaveCount(0);
  p.state.revision = '2'; p.hint(); await expect(banner).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss update' }).click(); p.hint(); await page.waitForTimeout(2300); await expect(banner).toHaveCount(0);
  p.state.revision = '3'; p.hint(); await expect(banner).toBeVisible(); p.state.denied = true; p.hint(); await expect(banner).toHaveCount(0); await expect(page.getByText('PRIVATE PROVIDER DETAIL')).toHaveCount(0);
});
test('background clears banners and returns with a silent inbox baseline', async ({ page }) => {
  test.setTimeout(60000);
  const p = await provider(page); await signIn(page); await expect(page.getByRole('button', { name: 'Find a ride', exact: true })).toBeVisible(); await expect.poll(() => p.state.reads).toBeGreaterThan(0);
  p.state.present = true; p.hint(); const banner = page.getByRole('button', { name: 'Open new message', exact: true }); await expect(banner).toBeVisible();
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(banner).toHaveCount(0); p.state.revision = '2'; const reads = p.state.reads;
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(() => p.state.reads).toBeGreaterThan(reads); await expect(banner).toHaveCount(0);
});
