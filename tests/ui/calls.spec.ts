import { test, expect, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, signIn, user } from '../support/auth-provider';
const booking = '00000000-0000-4000-8000-000000000061', callId = '00000000-0000-4000-8000-000000000091';
async function provider(page: Page, incoming = false) {
  type Call = Record<string, unknown>;
  const state = { call: null as Call | null, lost: false, drop: false, pauseRequest: false, setupFailures: 0, setupReads: 0, release: null as (() => void) | null, requests: [] as Record<string, unknown>[], joins: 0, media: 0 };
  const hints = new Set<() => void>(), receipts = new Map<string, Call>();
  const context = { bookingId: booking, rideId: '00000000-0000-4000-8000-000000000041', origin: 'Public library', destination: 'Demo campus',
    role: 'passenger', displayName: 'Demo Driver', canSend: true, blocked: false, blockedByYou: false, reason: 'ready',
    lastSeq: '0', readSeq: '0', unread: 0, lastBody: null, lastAt: null };
  const dto = () => state.call ? { ...state.call, serverTime: new Date().toISOString() } : null;
  const make = (incomingCall: boolean, kind = 'voice') => { const now = Date.now(); return ({
    callId, bookingId: booking, kind, status: 'ringing', incoming: incomingCall, displayName: 'Demo Driver',
    createdAt: new Date(now).toISOString(), deadline: new Date(now + 20000).toISOString(),
    acceptedAt: null, endedAt: null, connectedAt: null, endReason: null, serverTime: new Date().toISOString(),
    route: { origin: 'Public library', destination: 'Demo campus', departureAt: '2026-12-08T03:00:00Z' },
  }); };
  if (incoming) state.call = make(true);
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async () => { throw new Error('Capture must not start in signaling tests'); } });
  });
  await page.routeWebSocket('wss://sathchalo-browser-test.supabase.co/**', ws => {
    let topic = '', join: unknown;
    const hint = () => { if (topic) ws.send(JSON.stringify([join, null, topic, 'broadcast', { event: 'refresh', payload: {}, type: 'broadcast' }])); };
    hints.add(hint); ws.onClose(() => hints.delete(hint));
    ws.onMessage(raw => {
      if (typeof raw !== 'string' || !raw.trim()) return;
      const [joinRef, ref, name, event, payload] = JSON.parse(raw);
      if (event === 'phx_join') { expect(payload.config.private).toBe(true); expect(name).toBe('realtime:sathchalo:user:' + user.id); topic = name; join = joinRef; }
      if (['phx_join', 'phx_leave', 'heartbeat'].includes(event)) ws.send(JSON.stringify([joinRef, ref, name, 'phx_reply', { status: 'ok', response: {} }]));
    });
  });
  await mockProvider(page, { calls: true }, async route => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1)!;
    const reply = (json: unknown) => route.fulfill({ headers: corsHeaders, json });
    if (name === 'profiles') return reply([{ full_name: 'Demo Student', verification_status: 'verified', verification_valid_until: '2099-01-01T00:00:00Z' }]);
    if (name === 'staff_assignments') return reply([]);
    if (name === 'list_my_calls') return reply(state.call && (!route.request().postDataJSON().p_active_only || ['ringing', 'accepted'].includes(String(state.call.status))) ? [dto()] : []);
    if (name === 'resolve_call_operation') {
      const receipt = receipts.get(route.request().postDataJSON().p_operation_id);
      return reply(receipt ? { ...dto(), operationId: route.request().postDataJSON().p_operation_id } : null);
    }
    if (name === 'get_call_setup') {
      state.setupReads++;
      if (state.setupFailures-- > 0) return route.fulfill({ status: 503, headers: corsHeaders, json: { error: 'Synthetic temporary availability failure' } });
      return reply({ canTry: true });
    }
    if (name === 'list_my_chats') return reply([context]);
    if (name === 'list_chat_messages') return reply({
      context, messages: [], hasMore: false,
    });
    throw Error('Unexpected synthetic call RPC: ' + name);
  });
  await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/call-session', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    const action = route.request().postDataJSON(); state.requests.push(action);
    if (action.action === 'request' && state.pauseRequest) {
      await new Promise<void>(resolve => { state.release = resolve; });
      return route.abort().catch(() => {});
    }
    if (action.action === 'join') { state.joins++; return route.fulfill({ status: 503, headers: corsHeaders, json: { error: 'Synthetic media not configured' } }); }
    if (state.drop) return route.fulfill({ status: 503, headers: corsHeaders, json: { error: 'Synthetic uncertain outcome' } });
    if (action.action === 'request') state.call ??= make(false, action.kind);
    if (action.action === 'end' || (action.action === 'respond' && !action.accept)) {
      state.call = { ...state.call, status: action.action === 'end' ? 'ended' : 'declined', endedAt: new Date().toISOString(), endReason: action.action === 'end' ? 'ended' : 'declined' };
    }
    if (action.action === 'respond' && action.accept) {
      const now = Date.now();
      state.call = { ...state.call, status: 'accepted', acceptedAt: new Date(now).toISOString(), deadline: new Date(now + 300000).toISOString() };
    }
    receipts.set(action.operationId, state.call!);
    hints.forEach(hint => hint());
    return route.fulfill({ status: state.lost ? 503 : 200, headers: corsHeaders, json: state.lost ? { error: 'Synthetic lost response' } : { ...dto(), operationId: action.operationId } });
  });
  return { state, hint: () => hints.forEach(hint => hint()) };
}
async function conversation(page: Page) {
  await signIn(page); await expect(page.getByTestId('screen-portal-home')).toBeVisible();
  await page.getByRole('button', { name: 'Messages', exact: true }).click();
  await page.getByRole('button', { name: 'Conversation with Demo Driver', exact: true }).click();
  await expect(page.getByLabel('Start voice call', { exact: true })).toBeVisible();
}
test('outgoing call keeps centered identity, public trip context and cancel without starting media', async ({ page }) => {
  const f = await provider(page); await conversation(page);
  await page.getByRole('button', { name: 'Start voice call', exact: true }).click();
  const screen = page.getByTestId('screen-call'); await expect(screen.getByText('Ringing…', { exact: true })).toBeVisible();
  await expect(screen.getByText('Demo Driver', { exact: true })).toBeVisible();
  await expect(screen.getByText('Public library → Demo campus', { exact: true })).toBeVisible();
  expect(f.state.joins).toBe(0);
  await screen.getByRole('button', { name: 'End call', exact: true }).click();
  await expect(screen.getByText('Call ended', { exact: true })).toBeVisible();
  await screen.getByRole('button', { name: 'Back to messages', exact: true }).click();
  await expect(screen).toHaveCount(0);
});
test('incoming voice invitation appears on Home and decline never requests a room token', async ({ page }) => {
  const f = await provider(page, true); await signIn(page);
  const screen = page.getByTestId('screen-call'); await expect(screen.getByText('Incoming voice call', { exact: true })).toBeVisible();
  await expect(screen.getByText('Answer only when safe', { exact: true })).toBeVisible();
  await screen.getByRole('button', { name: 'Decline call', exact: true }).click();
  await expect(screen.getByText('Call declined', { exact: true })).toBeVisible(); expect(f.state.joins).toBe(0);
});
test('lost invitation response reconciles one receipt instead of making another invitation', async ({ page }) => {
  const f = await provider(page); f.state.lost = true; await conversation(page);
  await page.getByRole('button', { name: 'Start voice call', exact: true }).click();
  await expect(page.getByTestId('screen-call').getByText('Ringing…', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry same call action', exact: true })).toHaveCount(0);
  expect(f.state.requests.filter(a => a.action === 'request')).toHaveLength(1);
});
test('unconfirmed uncommitted invitation retries the identical operation reference only on explicit action', async ({ page }) => {
  const f = await provider(page); f.state.drop = true; await conversation(page);
  await page.getByRole('button', { name: 'Start video call', exact: true }).click();
  const retry = page.getByRole('button', { name: 'Retry same call action', exact: true }); await expect(retry).toBeVisible();
  expect(f.state.requests).toHaveLength(1); f.state.drop = false; await retry.click();
  await expect(page.getByTestId('screen-call').getByText('Ringing…', { exact: true })).toBeVisible();
  expect(f.state.requests[0]).toEqual(f.state.requests[1]); expect(f.state.joins).toBe(0);
});
test('accepted call reports a failed authorized admission without pretending media is connected', async ({ page }) => {
  const f = await provider(page, true); await signIn(page);
  await page.getByRole('button', { name: 'Accept voice call', exact: true }).click();
  await expect(page.getByText('Connection interrupted', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reconnect call', exact: true })).toBeVisible();
  expect(f.state.joins).toBe(1); await expect(page.getByText('Connected', { exact: true })).toHaveCount(0);
});
test('320px incoming call keeps tap targets and centered avatar without a visible scrollbar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await provider(page, true); await signIn(page);
  const screen = page.getByTestId('screen-call'); await expect(screen.getByText('Incoming voice call', { exact: true })).toBeVisible();
  const button = await screen.getByRole('button', { name: 'Accept voice call', exact: true }).boundingBox(); expect(button!.height).toBeGreaterThanOrEqual(48);
  const name = await screen.getByText('Demo Driver', { exact: true }).boundingBox(); expect(Math.abs(name!.x + name!.width / 2 - 160)).toBeLessThanOrEqual(1);
  expect(await screen.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.screenshot({ path: '.cache/call-incoming-320.png' });
});

function acceptedElsewhere() {
  const now = Date.now();
  return { callId, bookingId: booking, kind: 'voice', status: 'accepted', incoming: false, displayName: 'Demo Driver',
    createdAt: new Date(now - 2000).toISOString(), acceptedAt: new Date(now - 1000).toISOString(),
    deadline: new Date(now + 299000).toISOString(), endedAt: null, connectedAt: new Date(now - 500).toISOString(), endReason: null,
    route: { origin: 'Public library', destination: 'Demo campus', departureAt: '2026-12-13T03:00:00Z' } };
}
async function background(page: Page) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
test('a passive second session backgrounds without ending another device call or joining media', async ({ page }) => {
  const f = await provider(page); f.state.call = acceptedElsewhere(); await signIn(page);
  await expect(page.getByRole('button', { name: 'Join accepted call', exact: true })).toBeVisible();
  const endRequest = page.waitForRequest(request => {
    try { return request.url().endsWith('/functions/v1/call-session') && request.postDataJSON()?.action === 'end'; }
    catch { return false; }
  }, { timeout: 1500 }).catch(() => null);
  await background(page); expect(await endRequest).toBeNull();
  expect(f.state.requests).toHaveLength(0); expect(f.state.joins).toBe(0); expect(f.state.call?.status).toBe('accepted');
});
test('a session that explicitly joined ends once on background even if admission failed', async ({ page }) => {
  const f = await provider(page); f.state.call = acceptedElsewhere(); await signIn(page);
  await page.getByRole('button', { name: 'Join accepted call', exact: true }).click();
  await expect(page.getByText('Connection interrupted', { exact: true })).toBeVisible(); expect(f.state.joins).toBe(1);
  await background(page);
  await expect.poll(() => f.state.requests.filter(action => action.action === 'end').length).toBe(1);
  expect(f.state.call?.status).toBe('ended');
});

test('backgrounding an uncommitted invitation releases the busy guard and permits only an explicit exact retry', async ({ page }) => {
  const f = await provider(page); f.state.pauseRequest = true; await conversation(page);
  await page.getByRole('button', { name: 'Start video call', exact: true }).click();
  await expect.poll(() => f.state.requests.length).toBe(1); await background(page);
  f.state.pauseRequest = false; f.state.release?.();
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  const retry = page.getByRole('button', { name: 'Retry same call action', exact: true });
  await expect(retry).toBeVisible(); expect(f.state.requests).toHaveLength(1);
  await retry.click(); await expect(page.getByTestId('screen-call').getByText('Ringing\u2026', { exact: true })).toBeVisible();
  expect(f.state.requests).toHaveLength(2); expect(f.state.requests[1]).toEqual(f.state.requests[0]); expect(f.state.joins).toBe(0);
});

test('transient call availability read recovers without leaving chat or sending an invitation', async ({ page }) => {
  test.setTimeout(60000);
  const f = await provider(page); f.state.setupFailures = 1; await signIn(page);
  await page.getByRole('button', { name: 'Messages', exact: true }).click();
  await page.getByRole('button', { name: 'Conversation with Demo Driver', exact: true }).click();
  await expect(page.getByLabel('Message', { exact: true })).toBeVisible();
  await expect.poll(() => f.state.setupReads).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole('button', { name: 'Start voice call', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start voice call', exact: true })).toBeVisible({ timeout: 22000 });
  expect(f.state.setupReads).toBeGreaterThanOrEqual(2); expect(f.state.requests).toHaveLength(0); expect(f.state.joins).toBe(0);
});
