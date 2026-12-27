const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const api = {};
new Function('exports', ts.transpileModule(readFileSync(require('node:path').resolve(__dirname, '../../src/lib/supabase/privateRefresh.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api);
const tick = () => new Promise(resolve => setImmediate(resolve));
function fixture(session) {
  const channels = [], removed = [];
  return { channels, removed, client: {
    auth: { getSession: session ?? (async () => ({ data: { session: { user: { id: 'synthetic-owner' } } } })) },
    realtime: { setAuth: async () => {} },
    channel: (name, config) => { const channel = { name, config, on: (_, filter, handler) => { if(filter.event==='refresh')channel.hint = handler;else channel.locationHint=handler;return channel; }, subscribe: handler => { channel.status = handler; return channel; } }; channels.push(channel); return channel; },
    removeChannel: async channel => { removed.push(channel); },
  } };
}
test('call/chat/notification listeners share one private owner channel and detach independently', async () => {
  const f = fixture(); let call = 0, chat = 0, notification = 0;
  const a = api.subscribePrivateRefresh(f.client, 'synthetic-owner', () => call++);
  const b = api.subscribePrivateRefresh(f.client, 'synthetic-owner', () => chat++);
  const c = api.subscribePrivateRefresh(f.client, 'synthetic-owner', () => notification++);
  await tick(); assert.equal(f.channels.length, 1); assert.deepEqual(f.channels[0].config, { config: { private: true } });
  f.channels[0].status('SUBSCRIBED'); assert.deepEqual([call, chat, notification], [1, 1, 1]);
  b(); f.channels[0].hint({ payload: { ignored: 'No content forwarded' } }); assert.deepEqual([call, chat, notification], [2, 1, 2]);
  assert.equal(f.removed.length, 0); a(); c(); assert.equal(f.removed.length, 1);
  f.channels[0].hint(); assert.equal(call, 2);
});
test('a late session check cannot subscribe after the final owner listener leaves', async () => {
  let resolve; const f = fixture(() => new Promise(done => { resolve = done; }));
  const stop = api.subscribePrivateRefresh(f.client, 'synthetic-owner', () => {}); stop();
  resolve({ data: { session: { user: { id: 'synthetic-owner' } } } }); await tick();
  assert.equal(f.channels[0].status, undefined); assert.equal(f.removed.length, 1);
});
test('a changed session cannot join the previous account channel', async () => {
  const f = fixture(async () => ({ data: { session: { user: { id: 'another-owner' } } } }));
  const stop = api.subscribePrivateRefresh(f.client, 'synthetic-owner', () => {});
  await tick(); assert.equal(f.channels[0].status, undefined); stop();
});
test('location hints share the owner channel without refreshing unrelated chat/call listeners',async()=>{
 const f=fixture();let ordinary=0,location=0;const a=api.subscribePrivateRefresh(f.client,'synthetic-owner',()=>ordinary++),b=api.subscribePrivateRefresh(f.client,'synthetic-owner',()=>location++,()=>{},'location');
 await tick();f.channels[0].status('SUBSCRIBED');f.channels[0].locationHint({payload:{ignored:'no coordinates forwarded'}});assert.deepEqual([ordinary,location],[1,2]);f.channels[0].hint();assert.deepEqual([ordinary,location],[2,2]);assert.equal(f.channels.length,1);a();b();assert.equal(f.removed.length,1);
});
