import { StyleSheet, View } from 'react-native';
import { VideoTrack } from '@livekit/react-native';
import { Track, type Room } from 'livekit-client';
import { AppText } from '@/components/AppText';

export function CallVideo({ room, version: _version }: { room: Room; version: number }) {
  const remote = [...room.remoteParticipants.values()][0];
  const publication = remote?.getTrackPublication(Track.Source.Camera);
  const local = room.localParticipant.getTrackPublication(Track.Source.Camera);
  return <View style={styles.viewport} accessibilityLabel="Video call">
    {remote && publication?.track && !publication.isMuted
      ? <VideoTrack objectFit="contain" style={styles.remote} trackRef={{ participant: remote, publication, source: Track.Source.Camera }} />
      : <AppText style={styles.text}>Waiting for video</AppText>}
    {local?.track && !local.isMuted && <View style={styles.self}><VideoTrack objectFit="contain" mirror style={styles.remote}
      trackRef={{ participant: room.localParticipant, publication: local, source: Track.Source.Camera }} /></View>}
  </View>;
}
const styles = StyleSheet.create({
  viewport: { width: '100%', height: 280, borderRadius: 20, backgroundColor: '#081C19', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  remote: { width: '100%', height: '100%' }, self: { width: 88, height: 90, position: 'absolute', bottom: 12, right: 12, borderRadius: 12, overflow: 'hidden', backgroundColor: '#234441' },
  text: { color: '#D0E7DE' },
});
