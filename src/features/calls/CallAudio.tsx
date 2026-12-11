import { useEffect } from 'react';
import { Track, type Room } from 'livekit-client';
export function CallAudio({ room, version }: { room: Room; version: number }) {
  useEffect(() => {
    const elements: HTMLMediaElement[] = [];
    for (const participant of room.remoteParticipants.values()) {
      for (const publication of participant.trackPublications.values()) {
        if (!publication.track || publication.kind !== Track.Kind.Audio || publication.isMuted) continue;
        const element = publication.track.attach(); elements.push(element);
        element.autoplay = true; element.style.display = 'none'; document.body.append(element);
        void element.play().catch(() => {});
      }
    }
    return () => {
      for (const participant of room.remoteParticipants.values()) participant.trackPublications.forEach(p => {
        if (p.kind === Track.Kind.Audio) p.track?.detach().forEach(element => element.remove());
      });
      elements.forEach(element => { element.pause(); element.srcObject = null; element.remove(); });
    };
  }, [room, version]);
  return null;
}
