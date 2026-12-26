import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { VideoTrack } from '@livekit/react-native';
import { Track, type Room } from 'livekit-client';
import { AppText } from '@/components/AppText';
import { cameraAspect, fitVideo, previewVideo } from './videoLayout';

export function CallVideo({ room, version }: { room: Room; version: number }) {
  const remote = [...room.remoteParticipants.values()][0];
  const publication = remote?.getTrackPublication(Track.Source.Camera);
  const local = room.localParticipant.getTrackPublication(Track.Source.Camera);
  const [bounds, setBounds] = useState({ width: 0, height: 0 }), [shape, setShape] = useState({ remote: cameraAspect(publication), local: cameraAspect(local) });
  useEffect(() => { const read = () => { const next = { remote: cameraAspect(publication), local: cameraAspect(local) }; setShape(old => old.remote === next.remote && old.local === next.local ? old : next); }; read(); const timer = setInterval(read, 1000); return () => clearInterval(timer); }, [room, version, publication, local]);
  const frame = fitVideo(bounds, shape.remote), preview = previewVideo(frame, shape.local);
  return <View style={styles.stage} onLayout={e => setBounds(e.nativeEvent.layout)} testID="call-video-stage"><View style={[styles.viewport, frame]} accessibilityLabel="Video call">
    {remote && publication?.track && !publication.isMuted
      ? <VideoTrack objectFit="contain" zOrder={0} style={styles.remote} trackRef={{ participant: remote, publication, source: Track.Source.Camera }} />
      : <AppText style={styles.text}>Waiting for video</AppText>}
    {local?.track && !local.isMuted && preview && <View style={[styles.self, preview]}><VideoTrack objectFit="contain" mirror zOrder={1} style={styles.remote}
      trackRef={{ participant: room.localParticipant, publication: local, source: Track.Source.Camera }} /></View>}
  </View></View>;
}
const styles = StyleSheet.create({
  stage: { width: '100%', flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' },
  viewport: { borderRadius: 20, backgroundColor: '#081C19', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  remote: { width: '100%', height: '100%' }, self: { position: 'absolute', bottom: 10, right: 10, borderWidth: 2, borderColor: '#91E3CC', borderRadius: 12, overflow: 'hidden', backgroundColor: '#142B22' },
  text: { color: '#D0E7DE' },
});
