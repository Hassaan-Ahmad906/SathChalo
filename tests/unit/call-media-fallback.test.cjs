const assert = require('node:assert/strict');
const { test } = require('node:test');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const sdk = require('livekit-client');
const source = name => ts.transpileModule(readFileSync(require('node:path').resolve(__dirname,
  '../../src/features/calls/' + name + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture(denyCamera = false) {
  let cursor = 0, joins = 0; const slots = [], effects = [], rooms = [], permissions = [], api = {}, subscriptions = {};
  const react = {
    useState(initial) { const id = cursor++; slots[id] ??= { value: typeof initial === 'function' ? initial() : initial };
      return [slots[id].value, value => { slots[id].value = typeof value === 'function' ? value(slots[id].value) : value; }]; },
    useRef(initial) { const id = cursor++; return slots[id] ??= { current: initial }; },
    useCallback(value) { cursor++; return value; },
    useEffect(run, dependencies) { const id = cursor++, previous = slots[id];
      if (!previous || dependencies.some((v, i) => !Object.is(v, previous.dependencies[i]))) {
        slots[id] = { dependencies, cleanup: null }; effects.push(() => { previous?.cleanup?.(); slots[id].cleanup = run(); });
      } },
  };
  const publication = kind => ({ kind, choices: [], setSubscribed(value) { this.choices.push(value); } });
  class Room extends EventEmitter {
    constructor() { super(); rooms.push(this); this.disconnects = 0; this.canPlaybackAudio = true;
      this.audio = publication(sdk.Track.Kind.Audio); this.video = publication(sdk.Track.Kind.Video);
      this.remoteParticipants = new Map();
      this.localParticipant = { trackPublications: new Map(), isMicrophoneEnabled: false, isCameraEnabled: false,
        setMicrophoneEnabled: async value => { this.localParticipant.isMicrophoneEnabled = value; },
        setCameraEnabled: async value => { this.localParticipant.isCameraEnabled = value; } };
    }
    async connect(_url, _token, options) { this.options = options;
      this.remoteParticipants.set('synthetic-peer', { trackPublications: new Map([['a', this.audio], ['v', this.video]]) });
      this.emit(sdk.RoomEvent.Connected);
    }
    async disconnect() { this.disconnects++; }
  }
  new Function('exports', 'require', source('audioSubscriptions'))(subscriptions, () => sdk);
  const imports = { react, 'livekit-client': { ...sdk, Room, setLogLevel() {} },
    './callRepository': { joinCall: async () => { joins++; return { url: 'wss://synthetic.invalid', token: 'synthetic-test-ticket' }; } },
    './audioSubscriptions': subscriptions,
    './mediaPlatform': { prepareMedia: async video => { permissions.push(video); if (video && denyCamera) throw Error('camera'); },
      startAudio: async () => {}, stopAudio: async () => {}, selectSpeaker: async () => true } };
  new Function('exports', 'require', source('useCallMedia'))(api, name => { assert.ok(Object.hasOwn(imports, name)); return imports[name]; });
  const client = {}, call = { status: 'accepted', callId: 'synthetic-call', kind: 'video' };
  const render = () => { cursor = 0; const value = api.useCallMedia(client, 'synthetic-user', call, call.callId);
    while (effects.length) effects.shift()(); return value; };
  return { render, rooms, permissions, joins: () => joins,
    close: () => { for (const slot of slots) slot?.cleanup?.(); } };
}

test('switching connected video to audio preserves the accepted room and stops incoming video', async () => {
  const f = fixture();
  try {
    f.render(); await tick(); const connected = f.render(); assert.equal(connected.phase, 'connected');
    const room = f.rooms[0]; assert.equal(room.localParticipant.isCameraEnabled, true);
    connected.audioOnly(); await tick(); const audio = f.render(); await tick();
    assert.equal(audio.audioOnlyMode, true); assert.equal(audio.camera, false);
    assert.equal(f.rooms.length, 1); assert.equal(f.joins(), 1); assert.equal(room.disconnects, 0);
    assert.equal(room.localParticipant.isCameraEnabled, false);
    assert.deepEqual(room.video.choices, [false]); assert.deepEqual(room.audio.choices, [true]);
  } finally { f.close(); }
  assert.equal(f.rooms[0].disconnects, 1);
});

test('explicit denied-camera fallback retries microphone-only and disables automatic video subscription', async () => {
  const f = fixture(true);
  try {
    f.render(); await tick(); const denied = f.render(); assert.equal(denied.phase, 'permission'); assert.equal(f.joins(), 0);
    denied.audioOnly(); f.render(); await tick(); const audio = f.render();
    assert.equal(audio.phase, 'connected'); assert.equal(audio.audioOnlyMode, true);
    assert.deepEqual(f.permissions, [true, false]); assert.equal(f.rooms[0].options.autoSubscribe, false);
    assert.equal(f.rooms[0].localParticipant.isCameraEnabled, false);
    assert.deepEqual(f.rooms[0].video.choices, [false]); assert.deepEqual(f.rooms[0].audio.choices, [true]);
  } finally { f.close(); }
});
