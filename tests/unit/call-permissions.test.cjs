const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const source = readFileSync(require('node:path').resolve(__dirname, '../../src/features/calls/mediaPlatform.native.ts'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
function fixture() {
  const listeners = new Set(), requests = [], api = {}, timers = new Map(), audio = { configured: 0, started: 0 };
  let timerId = 0;
  const app = { currentState: 'active', addEventListener: (_, callback) => {
    listeners.add(callback); return { remove: () => listeners.delete(callback) };
  } };
  const permission = { PERMISSIONS: { RECORD_AUDIO: 'mic', CAMERA: 'camera' }, RESULTS: { GRANTED: 'granted' },
    request: async name => { requests.push(name); return 'granted'; } };
  const imports = {
    'react-native': { AppState: app, PermissionsAndroid: permission, Platform: { OS: 'android' } },
    '@livekit/react-native': { AudioSession: {
      configureAudio: async () => { audio.configured++; await audio.configuration; },
      startAudioSession: async () => { audio.started++; },
    }, AndroidAudioTypePresets: {} },
    './nativeMedia': { initializeNativeMedia: async () => true },
  };
  new Function('exports', 'require', 'setTimeout', 'clearTimeout', ts.transpileModule(source,
    { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api, name => {
      assert.ok(Object.hasOwn(imports, name)); return imports[name];
    }, callback => { timers.set(++timerId, callback); return timerId; }, id => timers.delete(id));
  return { api, app, permission, requests, listeners, timers, audio,
    state: value => { app.currentState = value; for (const callback of [...listeners]) callback(value); } };
}

test('Android permission dialog preserves only pending initial setup until the app resumes', async () => {
  const f = fixture(), grant = deferred();
  f.permission.request = async name => { f.requests.push(name); f.state('background'); return grant.promise; };
  let completed = false;
  const pending = f.api.prepareMedia(false, new AbortController().signal).then(() => { completed = true; });
  await tick(); assert.equal(f.api.isMediaPermissionPending(), true);
  grant.resolve('granted'); await tick();
  assert.equal(completed, false); assert.equal(f.listeners.size, 1);
  f.state('active'); await pending;
  assert.equal(completed, true); assert.equal(f.api.isMediaPermissionPending(), false);
  assert.equal(f.listeners.size, 0); assert.equal(f.timers.size, 0);
});

test('video asks for microphone then camera and clears setup state after grants', async () => {
  const f = fixture(); await f.api.prepareMedia(true, new AbortController().signal);
  assert.deepEqual(f.requests, ['mic', 'camera']); assert.equal(f.api.isMediaPermissionPending(), false);
});

test('denied microphone prevents camera requests and clears the permission exception', async () => {
  const f = fixture(); f.permission.request = async name => { f.requests.push(name); return 'denied'; };
  await assert.rejects(f.api.prepareMedia(true), /microphone/);
  assert.deepEqual(f.requests, ['mic']); assert.equal(f.api.isMediaPermissionPending(), false);
});

test('denied camera does not leave setup marked pending', async () => {
  const f = fixture(); f.permission.request = async name => name === 'mic' ? 'granted' : 'never_ask_again';
  await assert.rejects(f.api.prepareMedia(true), /camera/); assert.equal(f.api.isMediaPermissionPending(), false);
});

for (const denied of ['microphone', 'camera']) test(`Android ${denied} denial waits for the permission dialog to return foreground`, async () => {
  const f = fixture(); let settled = false;
  f.permission.request = async name => {
    if (name === (denied === 'microphone' ? 'mic' : 'camera')) { f.state('background'); return 'denied'; }
    return 'granted';
  };
  const pending = f.api.prepareMedia(true).then(() => { throw Error('Denied setup must fail'); }, error => { settled = true; return error; });
  await tick(); assert.equal(settled, false); assert.equal(f.api.isMediaPermissionPending(), true);
  f.state('active'); assert.equal((await pending).message, denied);
  assert.equal(f.api.isMediaPermissionPending(), false); assert.equal(f.listeners.size, 0); assert.equal(f.timers.size, 0);
});

test('aborting an open permission dialog immediately revokes its background exception', async () => {
  const f = fixture(), grant = deferred(), controller = new AbortController();
  f.permission.request = () => grant.promise;
  const pending = f.api.prepareMedia(true, controller.signal); await tick();
  assert.equal(f.api.isMediaPermissionPending(), true); controller.abort();
  assert.equal(f.api.isMediaPermissionPending(), false); grant.resolve('granted');
  await assert.rejects(pending, /aborted/); assert.equal(f.api.isMediaPermissionPending(), false);
});

test('genuine backgrounding after permission grant has a bounded wait and no media start', async () => {
  const f = fixture(); f.permission.request = async () => { f.state('background'); return 'granted'; };
  const pending = f.api.prepareMedia(false); await tick();
  assert.equal(f.timers.size, 1);
  for (const timeout of [...f.timers.values()]) timeout();
  await assert.rejects(pending, /background/);
  assert.equal(f.api.isMediaPermissionPending(), false); assert.equal(f.listeners.size, 0); assert.equal(f.timers.size, 0);
});

test('aborting the resume wait removes its listener and cannot resume obsolete setup', async () => {
  const f = fixture(), controller = new AbortController();
  f.permission.request = async () => { f.state('background'); return 'granted'; };
  const pending = f.api.prepareMedia(false, controller.signal); await tick(); controller.abort();
  await assert.rejects(pending, /aborted/); f.state('active');
  assert.equal(f.listeners.size, 0); assert.equal(f.timers.size, 0); assert.equal(f.api.isMediaPermissionPending(), false);
});

test('a setup started outside the foreground requests no permission', async () => {
  const f = fixture(); f.state('background');
  await assert.rejects(f.api.prepareMedia(false), /background/); assert.deepEqual(f.requests, []);
});

test('an already cancelled setup cannot configure or activate Android audio', async () => {
  const f = fixture(), controller = new AbortController(); controller.abort();
  await assert.rejects(f.api.startAudio(true, controller.signal), /aborted/);
  assert.equal(f.audio.configured, 0); assert.equal(f.audio.started, 0);
});

test('cancellation during Android audio configuration prevents late session activation', async () => {
  const f = fixture(), configured = deferred(), controller = new AbortController();
  f.audio.configuration = configured.promise;
  const pending = f.api.startAudio(true, controller.signal); await tick(); controller.abort(); configured.resolve();
  await assert.rejects(pending, /aborted/); assert.equal(f.audio.configured, 1); assert.equal(f.audio.started, 0);
});
