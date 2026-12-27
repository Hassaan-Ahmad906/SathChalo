const assert = require('node:assert/strict'), { test } = require('node:test');
const ts = require('typescript'), fs = require('node:fs'), api = {};
new Function('exports', ts.transpileModule(fs.readFileSync('src/features/notifications/alertFeed.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(api);
const now = Date.now(), item = (id, revision = '1', more = {}) => ({ id, revision, bookingId: 'booking', type: 'message_received', createdAt: new Date(now).toISOString(), readAt: null, ...more });
test('foreground starts silently, deduplicates hints and rejects older revisions including large integers', () => {
  const feed = api.createAlertFeed(); assert.deepEqual(feed.accept([item('one')], now), []);
  assert.deepEqual(feed.accept([item('one')], now), []);
  assert.equal(feed.accept([item('one', '9007199254740993')], now).length, 1);
  assert.deepEqual(feed.accept([item('one', '9007199254740992')], now), []);
  assert.deepEqual(feed.accept([item('one', '9007199254740993')], now), []);
});
test('old/read/call updates stay silent and a fresh foreground session never replays a missed inbox', () => {
  const feed = api.createAlertFeed(); feed.accept([], now);
  assert.deepEqual(feed.accept([item('read', '1', { readAt: new Date(now).toISOString() }), item('old', '1', { createdAt: new Date(now - 61000).toISOString() }), item('call', '1', { type: 'incoming_call' }), item('future', '1', { createdAt: new Date(now + 6000).toISOString() })], now), []);
  assert.equal(feed.accept([item('new')], now).length, 1);
  assert.deepEqual(api.createAlertFeed().accept([item('new', '2')], now), []);
});
test('same conversation, notification center and private workflows suppress banners', () => {
  for (const path of ['/staff', '/staff/operations', '/verification', '/driver', '/notifications', '/rides/offer', '/email-signup']) assert.equal(api.allowsActivityAlert(path, item('one')), false);
  assert.equal(api.allowsActivityAlert('/chat/booking', item('one')), false);
  for (const path of ['/home', '/requests', '/inbox', '/chat/other']) assert.equal(api.allowsActivityAlert(path, item('one')), true);
});
