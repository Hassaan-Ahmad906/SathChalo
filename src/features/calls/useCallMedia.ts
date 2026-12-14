import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ConnectionQuality, LogLevel, Room, RoomEvent, Track, VideoPresets, setLogLevel } from 'livekit-client';
import { joinCall, type Call } from './callRepository';
import { prepareMedia, selectSpeaker, startAudio, stopAudio } from './mediaPlatform';
import { subscribeToCallAudio } from './audioSubscriptions';

type Phase = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'permission' | 'error' | 'disconnected';
export function useCallMedia(client: SupabaseClient, who: string, call: Call | null, consent: string | null) {
  const [phase, setPhase] = useState<Phase>('idle'), [room, setRoom] = useState<Room | null>(null), [version, setVersion] = useState(0);
  const [microphone, setMicrophone] = useState(true), [camera, setCamera] = useState(false), [speaker, setSpeaker] = useState(false);
  const [notice, setNotice] = useState(''), [weak, setWeak] = useState(false), [audioOnlyFor, setAudioOnlyFor] = useState<string | null>(null), [retry, setRetry] = useState(0);
  const [owner, setOwner] = useState<string | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const roomRef = useRef<Room | null>(null), controlBusy = useRef(false), cleanupRef = useRef<() => void>(() => {});
  const live = call?.status === 'accepted' && consent === call.callId;
  const callKey = live ? call.callId : null, kind = call?.kind;
  const audioOnly = !!callKey && audioOnlyFor === callKey;
  const audioOnlyRef = useRef(audioOnly);
  useEffect(() => { audioOnlyRef.current = audioOnly; }, [audioOnly]);
  const audioSubscriptions = useRef<{ room: Room; stop: () => void } | null>(null);
  const audioStopped = useRef<Promise<void>>(Promise.resolve());
  // Latest DTO is used for one admission attempt, never stored persistently.
  const currentCall = useRef(call);
  useEffect(() => { currentCall.current = call; }, [call]);
  const stop = useCallback(() => { cleanupRef.current(); }, []);
  const hasRoom = useCallback(() => roomRef.current !== null, []);
  useEffect(() => {
    if (!callKey || !kind) return;
    let stopped = false, audioRequested = false, activeRoom: Room | null = null; const abort = new AbortController();
    const audioOnly = audioOnlyRef.current;
    const stopTracks = () => activeRoom?.localParticipant.trackPublications.forEach(p => p.track?.stop());
    const deadline = setTimeout(() => {
      if (stopped) return;
      release(); setOwner(callKey); setPhase('error');
      setNotice('The call could not connect. Check your connection and try again.');
    }, 20000);
    const release = () => {
      if (stopped) return;
      stopped = true; abort.abort(); clearTimeout(deadline);
      setRoom(null);
      const previous = activeRoom;
      if (audioSubscriptions.current?.room === previous) { audioSubscriptions.current.stop(); audioSubscriptions.current = null; }
      if (roomRef.current === previous) roomRef.current = null;
      stopTracks();
      if (previous) void previous.disconnect(true).catch(() => {});
      if (audioRequested) audioStopped.current = stopAudio().catch(() => {});
    };
    cleanupRef.current = release;
    const changed = () => { if (!stopped) setVersion(v => v + 1); };
    void (async () => {
      try {
        await prepareMedia(kind === 'video' && !audioOnly, abort.signal);
        if (stopped || abort.signal.aborted) return;
        setOwner(callKey); setPhase('connecting'); setNotice(''); setWeak(false); setAudioBlocked(false); setCamera(false); setMicrophone(true); setSpeaker(kind === 'video');
        const selected = currentCall.current;
        if (!selected || selected.callId !== callKey) return;
        await audioStopped.current;
        if (stopped || abort.signal.aborted) return;
        const admission = await joinCall(client, who, selected, abort.signal);
        if (stopped || abort.signal.aborted) return;
        setLogLevel(LogLevel.silent);
        const next = new Room({
          adaptiveStream: true, dynacast: true,
          videoCaptureDefaults: { resolution: VideoPresets.h720.resolution, facingMode: 'user' },
          publishDefaults: { videoEncoding: VideoPresets.h720.encoding, simulcast: true },
        });
        activeRoom = next; roomRef.current = next;
        if (audioOnly) audioSubscriptions.current = { room: next, stop: subscribeToCallAudio(next) };
        next.on(RoomEvent.TrackSubscribed, changed).on(RoomEvent.TrackUnsubscribed, changed)
          .on(RoomEvent.TrackMuted, changed).on(RoomEvent.TrackUnmuted, changed)
          .on(RoomEvent.LocalTrackPublished, changed).on(RoomEvent.LocalTrackUnpublished, changed);
        next.on(RoomEvent.Reconnecting, () => { if (!stopped) setPhase('reconnecting'); });
        next.on(RoomEvent.Reconnected, () => { if (!stopped) setPhase('connected'); });
        next.on(RoomEvent.Disconnected, () => { if (!stopped) { release(); setRoom(null); setPhase('disconnected'); } });
        next.on(RoomEvent.ConnectionQualityChanged, () => { if (!stopped) setWeak([next.localParticipant, ...next.remoteParticipants.values()]
          .some(p => p.connectionQuality === ConnectionQuality.Poor || p.connectionQuality === ConnectionQuality.Lost)); });
        next.on(RoomEvent.AudioPlaybackStatusChanged, () => { if (!stopped) setAudioBlocked(!next.canPlaybackAudio); });
        audioRequested = true;
        await startAudio(kind === 'video', abort.signal); if (stopped || abort.signal.aborted) { release(); return; }
        await next.connect(admission.url, admission.token, { autoSubscribe: !audioOnly, peerConnectionTimeout: 10000, websocketTimeout: 10000 });
        if (stopped || abort.signal.aborted) { release(); return; }
        await next.localParticipant.setMicrophoneEnabled(true);
        if (stopped || abort.signal.aborted) { stopTracks(); release(); return; }
        if (kind === 'video' && !audioOnly) await next.localParticipant.setCameraEnabled(true);
        if (stopped || abort.signal.aborted) { stopTracks(); release(); return; }
        clearTimeout(deadline); setRoom(next); setCamera(kind === 'video' && !audioOnly); setPhase('connected');
      } catch (error) {
        if (stopped) { stopTracks(); return; }
        release(); setRoom(null);
        setOwner(callKey);
        const denied = error instanceof Error && (['microphone', 'camera'].includes(error.message) || ['NotAllowedError', 'PermissionDeniedError'].includes(error.name));
        setPhase(denied ? 'permission' : 'error');
        setNotice(denied ? 'Allow the microphone to talk. Video also needs camera access.' : 'The call could not connect. Check your connection and try again.');
      }
    })();
    return () => { release(); if (cleanupRef.current === release) cleanupRef.current = () => {}; };
  }, [client, who, callKey, kind, retry]);
  const control = async (action: (r: Room) => Promise<void>) => {
    const current = roomRef.current; if (!current || controlBusy.current || phase !== 'connected') return;
    controlBusy.current = true;
    try { await action(current); if (roomRef.current === current) { setNotice(''); setVersion(v => v + 1); } }
    catch { if (roomRef.current === current) setNotice('That control could not change. Try again.'); }
    finally { controlBusy.current = false; }
  };
  return { phase: !live ? 'idle' as const : owner !== callKey ? 'connecting' as const : phase,
    room: live && owner === callKey ? room : null, version, microphone, camera, speaker, weak: live && weak, notice: live && owner === callKey ? notice : '', stop, hasRoom,
    audioOnlyMode: audioOnly, audioBlocked: live && audioBlocked, resumeAudio: () => control(async r => { await r.startAudio(); setAudioBlocked(!r.canPlaybackAudio); }),
    retry: () => setRetry(v => v + 1), audioOnly: () => {
      if (roomRef.current && phase === 'connected') void control(async r => {
        await r.localParticipant.setCameraEnabled(false);
        if (roomRef.current !== r) return;
        audioSubscriptions.current?.stop();
        audioSubscriptions.current = { room: r, stop: subscribeToCallAudio(r) };
        setCamera(false); setAudioOnlyFor(callKey);
      });
      else { setAudioOnlyFor(callKey); setRetry(v => v + 1); }
    },
    toggleMicrophone: () => control(async r => { const on = !r.localParticipant.isMicrophoneEnabled; await r.localParticipant.setMicrophoneEnabled(on); if (roomRef.current === r) setMicrophone(on); }),
    toggleCamera: () => control(async r => { const on = !r.localParticipant.isCameraEnabled; await r.localParticipant.setCameraEnabled(on); if (roomRef.current === r) setCamera(on); }),
    toggleSpeaker: () => control(async () => { if (!await selectSpeaker(!speaker)) throw new Error('route'); setSpeaker(!speaker); }),
    videoTrack: Track.Source.Camera };
}
