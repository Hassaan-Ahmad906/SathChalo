import { useEffect, useRef } from 'react';
import { Track, type Room } from 'livekit-client';
import { View, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';

// React DOM is isolated to the browser platform file.
export function CallVideo({ room, version }: { room: Room; version: number }) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = target.current; if (!host) return;
    const elements: HTMLMediaElement[] = [];
    for (const participant of [...room.remoteParticipants.values(), room.localParticipant]) {
      for (const publication of participant.trackPublications.values()) {
        if (!publication.track || publication.isMuted || publication.kind !== Track.Kind.Video) continue;
        const element = publication.track.attach(); elements.push(element);
        element.autoplay = true; element.setAttribute('playsinline', '');
        if (element instanceof HTMLVideoElement) {
          element.muted = participant.isLocal;
          element.style.cssText = participant.isLocal
            ? 'position:absolute;bottom:12px;right:12px;width:88px;height:90px;object-fit:contain;border-radius:12px;background:#234441'
            : 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain';
        } else element.style.display = 'none';
        host.append(element); void element.play().catch(() => {});
      }
    }
    return () => {
      for (const participant of [...room.remoteParticipants.values(), room.localParticipant]) {
        participant.trackPublications.forEach(p => { if (p.kind === Track.Kind.Video) p.track?.detach().forEach(element => element.remove()); });
      }
      elements.forEach(element => { element.pause(); element.srcObject = null; element.remove(); });
    };
  }, [room, version]);
  return <View style={styles.viewport}><AppText style={styles.text}>Waiting for video</AppText>
    <div ref={target} aria-label="Video call" style={{ position: 'absolute', inset: 0 }} /></View>;
}
const styles = StyleSheet.create({ viewport: { width: '100%', height: 280, borderRadius: 20, backgroundColor: '#081C19', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, text: { color: '#D0E7DE' } });
