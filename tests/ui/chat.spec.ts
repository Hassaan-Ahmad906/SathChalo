import { test, expect, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, signIn, user } from '../support/auth-provider';

const bookingId = '00000000-0000-4000-8000-000000000061', rideId = '00000000-0000-4000-8000-000000000041';
type Item = { id: string; seq: string; clientId: string | null; mine: boolean; body: string; createdAt: string };
async function provider(page: Page) {
  const state = { messages: [] as Item[], blocked: false, denied: false, lost: false, dropBeforeCommit: false, joins: 0, read: '0', reason: 'ready', empty: false, calls: [] as { name: string; args: Record<string, unknown> }[] };
  const receivers = new Set<() => void>();
  const disconnectors = new Set<() => void>();
  await page.routeWebSocket('wss://sathchalo-browser-test.supabase.co/**', ws => {
    let topic = '', join: unknown;
    const hint = () => { if (topic) ws.send(JSON.stringify([join, null, topic, 'broadcast', { event: 'refresh', payload: {}, type: 'broadcast' }])); };
    const disconnect = () => ws.close({ code: 1001, reason: 'Synthetic reconnect test' });
    receivers.add(hint); disconnectors.add(disconnect); ws.onClose(() => { receivers.delete(hint); disconnectors.delete(disconnect); });
    ws.onMessage(raw => {
      if (typeof raw !== 'string') return;
      const [joinRef, ref, name, event, payload] = JSON.parse(raw);
      if (event === 'phx_join') { expect(payload.config.private).toBe(true); expect(name).toBe('realtime:sathchalo:user:' + user.id); topic = name; join = joinRef; state.joins++; }
      if (['phx_join', 'phx_leave', 'heartbeat'].includes(event)) ws.send(JSON.stringify([joinRef, ref, name, 'phx_reply', { status: 'ok', response: {} }]));
    });
  });
  const context = () => ({ bookingId, rideId, origin: 'Public library', destination: 'Demo campus', role: 'passenger', displayName: 'Demo Driver',
    canSend: !state.blocked && state.reason === 'ready', blockedByYou: state.blocked, blocked: state.blocked, reason: state.blocked ? 'blocked' : state.reason,
    lastSeq: state.messages.at(-1)?.seq ?? '0', readSeq: state.read, unread: state.messages.filter(m => !m.mine && BigInt(m.seq) > BigInt(state.read)).length,
    lastBody: state.messages.at(-1)?.body ?? null, lastAt: state.messages.at(-1)?.createdAt ?? null });
  await mockProvider(page, {}, async route => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1)!;
    const reply = (json: unknown, status = 200) => route.fulfill({ headers: corsHeaders, json, status });
    if (name === 'profiles') return reply([{ full_name: 'Demo Student', verification_status: 'verified', verification_valid_until: '2099-01-01T00:00:00Z' }]);
    if (name === 'staff_assignments') return reply([]);
    const args = route.request().postDataJSON(); state.calls.push({ name, args });
    if (state.denied) return reply({ code: '42501', message: 'PRIVATE PROVIDER DETAIL' }, 403);
    if (name === 'list_my_chats') return reply(state.empty ? [] : [context()]);
    if (name === 'list_chat_messages') return reply({ context: context(), messages: state.messages.filter(m => BigInt(m.seq) > BigInt(String(args.p_after_seq))), hasMore: false });
    if (name === 'mark_chat_read') { state.read = String(args.p_through_seq); return reply(context()); }
    if (name === 'send_chat_message') {
      if (state.dropBeforeCommit) return reply({ code: 'XX000', message: 'PRIVATE PROVIDER DETAIL' }, 503);
      let item = state.messages.find(m => m.clientId === args.p_client_id);
      if (!item) { item = { id: '00000000-0000-4000-8000-' + String(701 + state.messages.length).padStart(12, '0'), seq: String(state.messages.length + 1), clientId: args.p_client_id, mine: true, body: args.p_body, createdAt: '2026-12-05T07:00:00Z' }; state.messages.push(item); }
      return state.lost ? reply({ code: 'XX000', message: 'PRIVATE PROVIDER DETAIL' }, 503) : reply(item);
    }
    if (name === 'set_chat_block') { state.blocked = Boolean(args.p_blocked); return reply({ operationId: args.p_operation_id, bookingId, blocked: state.blocked }); }
    throw Error('Unexpected chat RPC: ' + name);
  });
  return { state, hint: () => receivers.forEach(fn => fn()), disconnect: () => disconnectors.forEach(fn => fn()), incoming: (body: string) => state.messages.push({ id: '00000000-0000-4000-8000-' + String(801 + state.messages.length).padStart(12, '0'), seq: String(state.messages.length + 1), clientId: null, mine: false, body, createdAt: '2026-12-05T07:01:00Z' }) };
}
async function open(page: Page) { await signIn(page); await page.getByRole('button', { name: 'Messages', exact: true }).click(); await page.getByRole('button', { name: /^Conversation with Demo Driver(?:, \d+ unread)?$/ }).click(); await expect(page.getByLabel('Message', { exact: true })).toBeVisible(); }
test('private hints fetch incoming messages, mark visible history read and do not create an acknowledgment loop', async ({ page }) => {
  const p = await provider(page); await open(page); await page.getByRole('button', { name: 'Trip details', exact: true }).click(); await expect(page.getByLabel('Messages connected', { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Close details', exact: true }).click();
  p.incoming('Meet at the public library entrance.'); p.hint(); await expect(page.getByText('Meet at the public library entrance.', { exact: true })).toBeVisible();
  await expect.poll(() => p.state.read).toBe('1');
  await expect(page.getByText('Live updates', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Checking messages…', { exact: true })).toHaveCount(0);
  await page.getByLabel('Message', { exact: true }).fill('I will meet you there.'); await page.getByRole('button', { name: 'Send message', exact: true }).dblclick();
  await expect(page.getByText('I will meet you there.', { exact: true })).toBeVisible(); expect(p.state.calls.filter(c => c.name === 'send_chat_message')).toHaveLength(1);
  expect(p.state.calls.filter(c => c.name === 'mark_chat_read')).toHaveLength(1);
});
test('lost send response reconciles from private history without repeating or leaking a provider error', async ({ page }) => {
  const p = await provider(page); p.state.lost = true; await open(page);
  await page.getByLabel('Message', { exact: true }).fill('Synthetic uncertain send.'); await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByText('Synthetic uncertain send.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Message', { exact: true })).toHaveValue('');
  expect(p.state.calls.filter(c => c.name === 'send_chat_message')).toHaveLength(1); await expect(page.getByText('PRIVATE PROVIDER DETAIL')).toHaveCount(0);
});
test('block and unblock preserve readable history and closed trips remove the composer', async ({ page }) => {
  const p = await provider(page); p.incoming('Public meeting point only.'); await open(page);
  await page.getByRole('button', { name: 'Trip details', exact: true }).click();
  await page.getByRole('button', { name: 'Block this person', exact: true }).click(); await page.getByRole('button', { name: 'Confirm block', exact: true }).click();
  await expect(page.getByText('Messaging is blocked. Previous messages remain available.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Message', { exact: true })).toHaveCount(0); await expect(page.getByText('Public meeting point only.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Trip details', exact: true }).click();
  await page.getByRole('button', { name: 'Unblock this person', exact: true }).click(); await page.getByRole('button', { name: 'Confirm unblock', exact: true }).click(); await expect(page.getByLabel('Message', { exact: true })).toBeVisible();
  p.state.reason = 'closed'; p.hint(); await expect(page.getByText('This trip is closed. You can read previous messages.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Message', { exact: true })).toHaveCount(0);
});
test('revocation removes private history and composer, while an empty inbox offers a useful next action', async ({ page }) => {
  const p = await provider(page); p.incoming('Synthetic private history.'); await open(page); await expect(page.getByText('Synthetic private history.', { exact: true })).toBeVisible();
  p.state.denied = true; p.hint(); await expect(page.getByText('Synthetic private history.', { exact: true })).toHaveCount(0); await expect(page.getByLabel('Message', { exact: true })).toHaveCount(0);
  await expect(page.getByText('PRIVATE PROVIDER DETAIL')).toHaveCount(0); p.state.denied = false; p.state.empty = true;
  await page.getByRole('button', { name: 'Go back', exact: true }).click(); await expect(page.getByText('Your travel conversations', { exact: true })).toBeVisible();
});
test('uncommitted uncertain send requires an explicit retry with the identical client UUID', async ({ page }) => {
  const p = await provider(page); p.state.dropBeforeCommit = true; await open(page);
  await page.getByLabel('Message', { exact: true }).fill('Synthetic retry message.'); await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry message', exact: true })).toBeVisible();
  expect(p.state.calls.filter(c => c.name === 'send_chat_message')).toHaveLength(1); p.state.dropBeforeCommit = false;
  await page.getByRole('button', { name: 'Retry message', exact: true }).click(); await expect(page.getByText('Synthetic retry message.', { exact: true })).toBeVisible();
  const sends = p.state.calls.filter(c => c.name === 'send_chat_message'); expect(sends).toHaveLength(2); expect(sends[0]!.args.p_client_id).toBe(sends[1]!.args.p_client_id); expect(p.state.messages).toHaveLength(1);
});
test('transport reconnection fetches a missed message without relying on a replayed hint', async ({ page }) => {
  const p = await provider(page); await open(page); await page.getByRole('button', { name: 'Trip details', exact: true }).click(); await expect(page.getByLabel('Messages connected', { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Close details', exact: true }).click();
  const joins = p.state.joins; p.disconnect(); p.incoming('Synthetic message missed while disconnected.');
  await expect.poll(() => p.state.joins).toBeGreaterThan(joins); await expect(page.getByText('Synthetic message missed while disconnected.', { exact: true })).toBeVisible();
  await expect(page.getByText('Synthetic message missed while disconnected.', { exact: true })).toHaveCount(1);
});
test('narrow conversation keeps touch targets and readable text with no horizontal overflow', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 740 }); const p = await provider(page); p.incoming('Meet at the public station entrance.'); await open(page);
  await page.getByLabel('Message', { exact: true }).fill('I will meet you there.'); await page.getByRole('button', { name: 'Send message', exact: true }).click(); await expect(page.getByText('I will meet you there.', { exact: true })).toBeVisible();
  const bounds = await page.getByRole('button', { name: 'Send message', exact: true }).boundingBox(); expect(bounds!.width).toBeGreaterThanOrEqual(48); expect(bounds!.height).toBeGreaterThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByTestId('screen-conversation').getByRole('button', { name: 'Appearance', exact: true })).toHaveCount(0);
  await page.screenshot({ path: '.cache/chat-thread-browser.png' });
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Conversation with Demo Driver/ })).toBeVisible();
  await page.screenshot({ path: '.cache/chat-inbox-browser.png' });
});
