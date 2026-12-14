// Offline provider-adapter contract tests. All keys, rooms and tokens synthetic.
import { TokenVerifier } from 'livekit-server-sdk';
import { createCallMedia } from '../functions/_shared/call-media.ts';
const room = 'sc-00000000-0000-4000-8000-000000000001';
const secret = 'synthetic-unit-test-material-only-never-use-on-server';
function assert(value: unknown) { if (!value) throw new Error('Media contract assertion failed'); }
function configure() {
  Deno.env.set('LIVEKIT_URL', 'wss://synthetic.livekit.cloud');
  Deno.env.set('LIVEKIT_API_KEY', 'synthetic-test-key');
  Deno.env.set('LIVEKIT_API_SECRET', secret);
}
Deno.test('voice/video tokens are signed for one pseudonymous party and least-privilege sources for at most twenty seconds', async () => {
  configure(); const media = createCallMedia();
  for (const kind of ['voice', 'video']) {
    const token = await media.sign(room, 'p0', kind, 20);
    const claims = await new TokenVerifier('synthetic-test-key', secret).verify(token);
    assert(claims.sub === 'p0');
    assert(claims.exp! - claims.nbf! <= 20);
    const grant = claims.video!;
    assert(grant.room === room && grant.roomJoin === true && grant.canPublish === true && grant.canSubscribe === true);
    assert(grant.canPublishData === false && grant.canUpdateOwnMetadata === false);
    assert(JSON.stringify(grant.canPublishSources) === JSON.stringify(kind === 'voice' ? ['microphone'] : ['microphone', 'camera']));
    assert(!grant.roomAdmin && !grant.roomCreate && !grant.roomRecord);
    assert(!claims.metadata && !claims.name && !claims.attributes);
  }
});
Deno.test('invalid TTL and grants cannot fall through to SDK default six-hour access', async () => {
  configure(); const media = createCallMedia();
  for (const ttl of [0, 1, 21, NaN, Infinity, 2.5]) {
    let denied = false; try { await media.sign(room, 'p0', 'voice', ttl); } catch { denied = true; }
    assert(denied);
  }
  let denied = false; try { await media.sign('foreign', 'p2', 'screen', 20); } catch { denied = true; }
  assert(denied);
});
Deno.test('provider rooms have two seats and no agents; cleanup revokes both identities before deleting the room', async () => {
  configure();
  const original = globalThis.fetch; const calls: { method: string; body: Record<string, unknown> }[] = [];
  globalThis.fetch = (input, init) => {
    const method = new URL(String(input)).pathname.split('/').at(-1)!;
    const body = JSON.parse(String(init?.body)); calls.push({ method, body });
    return Promise.resolve(new Response(JSON.stringify(method === 'CreateRoom' ? { name: room, maxParticipants: 2 } : {}), { headers: { 'content-type': 'application/json' } }));
  };
  try {
    const media = createCallMedia(); await media.createRoom(room); await media.removeRoom(room);
    assert(calls[0].body.maxParticipants === 2 && calls[0].body.emptyTimeout === 20 && calls[0].body.departureTimeout === 15);
    assert(!calls[0].body.egress);
    assert(calls.length === 4 && calls[3].method === 'DeleteRoom');
    assert(calls.slice(1, 3).every(c => c.method === 'RemoveParticipant' && c.body.room === room
      && ['p0', 'p1'].includes(String(c.body.identity))
      && Number(c.body.revokeTokenTs) >= Math.floor(Date.now() / 1000) + 40));
  } finally { globalThis.fetch = original; }
});

Deno.test('room admission tolerates a slow bounded provider response while cleanup retains its short timeout', async () => {
  configure(); const original = globalThis.fetch;
  globalThis.fetch = (_input, init) => new Promise((resolve, reject) => {
    const signal = init?.signal;
    const cancel = () => { clearTimeout(timer); signal?.removeEventListener('abort', cancel); reject(new DOMException('Synthetic provider timeout', 'AbortError')); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', cancel); resolve(new Response(JSON.stringify({ name: room, maxParticipants: 2 }), { headers: { 'content-type': 'application/json' } })); }, 1900);
    signal?.addEventListener('abort', cancel, { once: true }); if (signal?.aborted) cancel();
  });
  try {
    const media = createCallMedia(); await media.createRoom(room);
    let cleanupTimedOut = false; try { await media.ping(); } catch { cleanupTimedOut = true; }
    assert(cleanupTimedOut);
  } finally { globalThis.fetch = original; }
});
