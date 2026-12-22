import { RoomEvent, Track, type RemoteParticipant, type RemoteTrackPublication, type Room } from 'livekit-client';

// Used with autoSubscribe:false: audio fallback must also stop downloading video.
export function subscribeToCallAudio(room: Room) {
  const publication = (track: RemoteTrackPublication) => track.setSubscribed(track.kind === Track.Kind.Audio);
  const participant = (peer: RemoteParticipant) => peer.trackPublications.forEach(publication);
  const synchronize = () => room.remoteParticipants.forEach(participant);
  room.on(RoomEvent.TrackPublished, publication).on(RoomEvent.ParticipantConnected, participant);
  room.on(RoomEvent.Connected, synchronize).on(RoomEvent.Reconnected, synchronize);
  synchronize();
  return () => {
    room.off(RoomEvent.TrackPublished, publication).off(RoomEvent.ParticipantConnected, participant);
    room.off(RoomEvent.Connected, synchronize).off(RoomEvent.Reconnected, synchronize);
  };
}
