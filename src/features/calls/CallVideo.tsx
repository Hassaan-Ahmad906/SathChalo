import { useEffect, useRef, useState } from 'react';
import { Track, type Room, type VideoTrack } from 'livekit-client';
import { View, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { cameraAspect, videoAspect } from './videoLayout';
import { attachVideo, layoutVideos } from './videoElements';

// React DOM is isolated to the browser platform file.
export function CallVideo({ room, version }: { room: Room; version: number }) {
  const target = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const host = target.current; if (!host) return;
    const remote = [...room.remoteParticipants.values()][0]?.getTrackPublication(Track.Source.Camera);
    const local = room.localParticipant.getTrackPublication(Track.Source.Camera);
    let remoteAspect = cameraAspect(remote), localAspect = cameraAspect(local);
    let remoteView: ReturnType<typeof attachVideo> | undefined, localView: ReturnType<typeof attachVideo> | undefined;
    const layout = () => layoutVideos(host, remoteView?.video, localView?.video, bounds, remoteAspect, localAspect);
    if (remote?.track && !remote.isMuted) remoteView = attachVideo(remote.track as VideoTrack, host, false, size => { remoteAspect = videoAspect(size); layout(); });
    if (local?.track && !local.isMuted) localView = attachVideo(local.track as VideoTrack, host, true, size => { localAspect = videoAspect(size); layout(); });
    layout();
    return () => { remoteView?.dispose(); localView?.dispose(); };
  }, [room, version, bounds]);
  return <View style={styles.stage} onLayout={e => { const { width, height } = e.nativeEvent.layout; setBounds(old => old.width === width && old.height === height ? old : { width, height }); }} testID="call-video-stage">
    <div ref={target} aria-label="Video call" style={{ position: 'relative', borderRadius: 20, overflow: 'hidden', background: '#081C19', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AppText style={styles.text}>Waiting for video</AppText></div></View>;
}
const styles = StyleSheet.create({ stage: { width: '100%', flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' }, text: { color: '#D0E7DE' } });
