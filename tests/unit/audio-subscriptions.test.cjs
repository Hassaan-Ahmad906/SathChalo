const assert = require('node:assert/strict');
const { test } = require('node:test');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const sdk = require('livekit-client');
const api = {};
new Function('exports', 'require', ts.transpileModule(readFileSync(require('node:path').resolve(__dirname,
  '../../src/features/calls/audioSubscriptions.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api, name => {
  assert.equal(name, 'livekit-client'); return sdk;
});
const publication = kind => ({ kind, subscriptions: [], setSubscribed(value) { this.subscriptions.push(value); } });
const peer = (...tracks) => ({ trackPublications: new Map(tracks.map((track, i) => [String(i), track])) });

test('audio fallback subscribes existing and subsequently announced audio, never remote video', () => {
  const audio = publication(sdk.Track.Kind.Audio), video = publication(sdk.Track.Kind.Video);
  const room = Object.assign(new EventEmitter(), { remoteParticipants: new Map([['existing', peer(audio, video)]]) });
  const stop = api.subscribeToCallAudio(room);
  assert.deepEqual(audio.subscriptions, [true]); assert.deepEqual(video.subscriptions, [false]);
  const arrivingAudio = publication(sdk.Track.Kind.Audio), arrivingVideo = publication(sdk.Track.Kind.Video);
  room.emit(sdk.RoomEvent.TrackPublished, arrivingAudio); room.emit(sdk.RoomEvent.TrackPublished, arrivingVideo);
  assert.deepEqual(arrivingAudio.subscriptions, [true]); assert.deepEqual(arrivingVideo.subscriptions, [false]);
  const reconnectAudio = publication(sdk.Track.Kind.Audio), reconnectVideo = publication(sdk.Track.Kind.Video);
  room.emit(sdk.RoomEvent.ParticipantConnected, peer(reconnectAudio, reconnectVideo));
  assert.deepEqual(reconnectAudio.subscriptions, [true]); assert.deepEqual(reconnectVideo.subscriptions, [false]);
  const initialAudio = publication(sdk.Track.Kind.Audio), initialVideo = publication(sdk.Track.Kind.Video);
  room.remoteParticipants.set('initial-snapshot', peer(initialAudio, initialVideo));
  room.emit(sdk.RoomEvent.Connected);
  assert.deepEqual(initialAudio.subscriptions, [true]); assert.deepEqual(initialVideo.subscriptions, [false]);
  room.emit(sdk.RoomEvent.Reconnected);
  assert.deepEqual(initialVideo.subscriptions, [false, false]);
  stop();
  const obsolete = publication(sdk.Track.Kind.Audio); room.emit(sdk.RoomEvent.TrackPublished, obsolete);
  assert.deepEqual(obsolete.subscriptions, []); assert.equal(room.listenerCount(sdk.RoomEvent.TrackPublished), 0);
  assert.equal(room.listenerCount(sdk.RoomEvent.ParticipantConnected), 0);
  assert.equal(room.listenerCount(sdk.RoomEvent.Connected), 0); assert.equal(room.listenerCount(sdk.RoomEvent.Reconnected), 0);
});
