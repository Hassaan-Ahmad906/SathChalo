import { test, expect, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, signIn, user } from '../support/auth-provider';
const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
async function provider(page: Page) {
  const state = { denied: false, stale: false, paged: false, callAlert: false, calls: [] as { name: string; args: Record<string, unknown> }[] };
  const hints = new Set<() => void>();
  await page.routeWebSocket('wss://sathchalo-browser-test.supabase.co/**', ws => {
    let topic = '', join: unknown; const hint = () => ws.send(JSON.stringify([join, null, topic, 'broadcast', { event: 'refresh', payload: {}, type: 'broadcast' }]));
    hints.add(hint); ws.onClose(() => hints.delete(hint));
    ws.onMessage(raw => { if (typeof raw !== 'string') return; const [jr, ref, name, event, payload] = JSON.parse(raw);
      if (event === 'phx_join') { expect(payload.config.private).toBe(true); expect(name).toBe('realtime:sathchalo:user:' + user.id); topic = name; join = jr; }
      if (['phx_join', 'phx_leave', 'heartbeat'].includes(event)) ws.send(JSON.stringify([jr, ref, name, 'phx_reply', { status: 'ok', response: {} }]));
    });
  });
  const n = (num: number, type: string) => ({ id: id(num), type, bookingId: id(61), rideId: id(41), createdAt: '2026-12-05T07:00:00.123456Z', readAt: null, revision: '2', body: 'PRIVATE NOTIFICATION BODY' });
  await mockProvider(page, { notifications: true }, async route => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1)!; const reply = (json: unknown, status = 200) => route.fulfill({ headers: corsHeaders, json, status });
    if (name === 'profiles') return reply([{ full_name: 'Demo Student', verification_status: 'verified', verification_valid_until: '2099-01-01T00:00:00Z' }]);
    if (name === 'staff_assignments') return reply([]); const args = route.request().postDataJSON(); state.calls.push({ name, args });
    if (state.denied) return reply({ code: '42501', message: 'PRIVATE PROVIDER DETAIL' }, 403);
    if (name === 'list_my_notifications') return reply({ items: state.callAlert ? [n(804, 'incoming_call')] : args.p_before_id ? [n(803, 'ride_completed')] : state.paged ? [n(801, 'booking_confirmed')] : [n(801, 'booking_confirmed'), n(802, 'message_received')], unread: 2, hasMore: state.paged && !args.p_before_id });
    if (name === 'read_notification') return reply({ id: args.p_notification_id, read: !state.stale, changed: state.stale });
    if (name === 'list_chat_messages') return reply({ context: { bookingId: id(61), rideId: id(41), origin: 'Public library', destination: 'Demo campus', role: 'passenger', displayName: 'Demo Driver', canSend: false, blockedByYou: false, blocked: false, reason: 'closed', lastSeq: '1', readSeq: '1', unread: 0, lastBody: 'Synthetic authorized history.', lastAt: '2026-12-05T07:00:00Z' }, messages: [{ id: id(901), seq: '1', clientId: null, mine: false, body: 'Synthetic authorized history.', createdAt: '2026-12-05T07:00:00Z' }], hasMore: false });
    throw Error('Unexpected notification RPC: ' + name);
  });
  return { state, hint: () => hints.forEach(fn => fn()) };
}
async function open(page: Page) { await signIn(page); await page.getByRole('button', { name: 'Notifications', exact: true }).click(); await expect(page.getByTestId('screen-notifications')).toBeVisible(); }
test('minimal notification inbox opens an independently authorized conversation and passes the exact version', async ({ page }) => {
  const p = await provider(page); await open(page); await expect(page.getByText('2 unread', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Seat confirmed, unread', exact: true })).toBeVisible();
  await expect(page.getByText('PRIVATE NOTIFICATION BODY')).toHaveCount(0); await page.getByRole('button', { name: 'New message, unread', exact: true }).click();
  await expect(page.getByText('Synthetic authorized history.', { exact: true })).toBeVisible(); const ack = p.state.calls.filter(c => c.name === 'read_notification'); expect(ack).toHaveLength(1); expect(ack[0]!.args).toEqual({ p_notification_id: id(802), p_revision: '2' });
});
test('a stale acknowledgment still opens fresh authorized content without silently repeating it', async ({ page }) => {
  const p = await provider(page); p.state.stale = true; await open(page); await page.getByRole('button', { name: 'New message, unread', exact: true }).click();
  await expect(page.getByText('Synthetic authorized history.', { exact: true })).toBeVisible(); expect(p.state.calls.filter(c => c.name === 'read_notification')).toHaveLength(1);
});
test('a call update opens authorized chat without granting or joining media', async ({ page }) => {
  const p = await provider(page); p.state.callAlert = true; await open(page);
  await page.getByRole('button', { name: 'Call update, unread', exact: true }).click();
  await expect(page.getByText('Synthetic authorized history.', { exact: true })).toBeVisible();
  expect(p.state.calls.some(c => /ticket|respond_to_call|request_call/.test(c.name))).toBe(false);
});
test('keyset pagination preserves microseconds and revocation removes the notification list', async ({ page }) => {
  const p = await provider(page); p.state.paged = true; await open(page); await page.getByRole('button', { name: 'Earlier updates', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Trip completed, unread', exact: true })).toBeVisible();
  expect(p.state.calls.some(c => c.args.p_before_id === id(801) && c.args.p_before_at === '2026-12-05T07:00:00.123456Z')).toBe(true);
  p.state.denied = true; p.hint(); await expect(page.getByRole('button', { name: 'Check approval requests', exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Trip completed, unread', exact: true })).toHaveCount(0); await expect(page.getByText('PRIVATE PROVIDER DETAIL')).toHaveCount(0);
  await expect(page.getByText('Updates unavailable', { exact: true })).toBeVisible();
});
