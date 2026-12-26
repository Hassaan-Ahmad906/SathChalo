import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Mic from 'lucide-react-native/icons/mic';
import MicOff from 'lucide-react-native/icons/mic-off';
import Video from 'lucide-react-native/icons/video';
import VideoOff from 'lucide-react-native/icons/video-off';
import Volume2 from 'lucide-react-native/icons/volume-2';
import PhoneOff from 'lucide-react-native/icons/phone-off';
import { BrandMark } from '@/components/BrandMark';
import { MotionView } from '@/components/MotionView';
import { AppText } from '@/components/AppText';
import { CallAudio } from './CallAudio';
import { CallVideo } from './CallVideo';
import type { Call, CallAction, CallKind } from './callRepository';
import type { useCallMedia } from './useCallMedia';

type Props = { visible: boolean; call: Call | null; kind: CallKind; busy: boolean; pending: CallAction | null;
  remaining: number; notice: string; media: ReturnType<typeof useCallMedia>;
  end: () => void; accept: () => void; check: () => void; retry: () => void; join: () => void };
const palette = { canvas: '#070E0C', surface: '#142B22', ink: '#FFFFFF', muted: '#D0E7DE', tint: '#E3F4ED', brand: '#91E3CC', red: '#B33238' };
const duration = (seconds: number) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
function Action({ label, onPress, danger, secondary, disabled }: { label: string; onPress: () => void; danger?: boolean; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, { backgroundColor: danger ? palette.red : secondary ? palette.surface : palette.brand, opacity: disabled ? 0.5 : pressed ? 0.7 : 1 }]}>
    <AppText variant="label" style={[styles.text, !danger && !secondary && { color: palette.canvas }]}>{label}</AppText>
  </Pressable>;
}
function Control({ icon: Icon, label, selected, danger, onPress, disabled }: { icon: LucideIcon; label: string; selected?: boolean; danger?: boolean; onPress: () => void; disabled?: boolean }) {
  return <View style={styles.control}><Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!selected, disabled: !!disabled }} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [styles.controlButton, { backgroundColor: danger ? palette.red : selected ? palette.tint : palette.surface, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}>
    <Icon size={24} strokeWidth={1.8} color={selected && !danger ? palette.canvas : palette.ink} aria-hidden />
  </Pressable><AppText style={styles.controlLabel}>{label}</AppText></View>;
}
export function CallModal({ visible, call, kind, busy, pending, remaining, notice, media, end, accept, check, retry, join }: Props) {
  const height = useWindowDimensions().height, short = height < 760, compact = height < 600;
  const ringing = call?.status === 'ringing', accepted = call?.status === 'accepted', terminal = !!call && !ringing && !accepted;
  const incoming = ringing && call.incoming, live = accepted && ['connected', 'reconnecting'].includes(media.phase);
  const video = kind === 'video' && !media.audioOnlyMode;
  const liveVideo = video && live && !!media.room;
  const title = (incoming ? 'Incoming ' : '') + (video ? 'video call' : 'voice call');
  const status = !call ? busy ? 'Starting your call…' : 'Call unavailable'
    : ringing ? incoming ? 'Incoming call' : 'Ringing…'
      : terminal ? call.status === 'declined' ? 'Call declined' : call.status === 'missed' ? 'Call missed' : call.status === 'revoked' ? 'Call unavailable' : 'Call ended'
        : media.phase === 'idle' ? 'Ready to join' : media.phase === 'reconnecting' ? 'Reconnecting…'
          : media.phase === 'connected' ? call.connectedAt ? 'Connected' : 'Waiting for your ride partner'
            : media.phase === 'permission' ? 'Permission needed' : media.phase === 'error' || media.phase === 'disconnected' ? 'Connection interrupted' : 'Connecting…';
  const name = call?.displayName ?? 'Your ride partner';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase();
  return <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={end}>
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']} testID="screen-call">
      <StatusBar style="light" />
      <View style={[styles.header, compact && styles.compactHeader]}><BrandMark size={20} /><AppText variant="heading" style={styles.text}>{title.charAt(0).toUpperCase() + title.slice(1)}</AppText></View>
      {liveVideo && media.room ? <View style={styles.videoBody}>
        <View style={styles.videoHeading}><AppText variant="heading" numberOfLines={1} style={styles.name}>{name}</AppText>
          <AppText style={styles.secondary}>{status} - {duration(remaining)} remaining</AppText></View>
        <CallVideo room={media.room} version={media.version} />
        {!!(notice || media.notice) && <AppText accessibilityRole="alert" style={styles.secondary}>{notice || media.notice}</AppText>}
        {media.weak && <AppText style={styles.secondary}>Weak connection. Try audio only.</AppText>}
      </View> : <ScrollView showsVerticalScrollIndicator={false} persistentScrollbar={false} bounces={false} contentContainerStyle={styles.body}>
        <MotionView pulse={!!ringing} style={[styles.avatar, short && styles.smallAvatar]}><AppText variant="display" style={[styles.initials, short && styles.smallInitials]}>{initials}</AppText></MotionView>
        <AppText variant="title" style={styles.name}>{name}</AppText><AppText style={styles.secondary}>{status}</AppText>
        {(ringing || accepted) && <View style={styles.badge}><AppText style={styles.badgeText}>Verified ride partner</AppText></View>}
        {call?.route && <View style={styles.route}><AppText style={styles.secondary}>{call.route.origin} → {call.route.destination}</AppText>
          {!short && <AppText style={styles.secondary}>{new Date(call.route.departureAt).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</AppText>}</View>}
        {accepted && <AppText style={styles.secondary}>{duration(remaining)} remaining</AppText>}
        {incoming && <View style={styles.info}><AppText variant="label" style={styles.infoText}>Answer only when safe</AppText>
          <AppText style={styles.infoText}>{kind === 'video' ? 'Camera and microphone start after acceptance.' : 'Microphone starts after you accept.'}</AppText></View>}
        {(notice || media.notice) && <AppText accessibilityRole="alert" style={styles.secondary}>{notice || media.notice}</AppText>}
        {media.weak && <View style={styles.info}><AppText style={styles.infoText}>{video ? 'Connection is weak. Continue with audio to use less data.' : 'Connection is weak. Audio may be interrupted.'}</AppText></View>}
        {(busy || (accepted && media.phase === 'connecting')) && <ActivityIndicator color={palette.tint} accessibilityLabel="Checking call" />}
      </ScrollView>}
      {accepted && media.room && <CallAudio room={media.room} version={media.version} />}
      <View style={[styles.footer, liveVideo && styles.videoFooter, compact && styles.compactFooter]}>
        {pending && !busy && <><Action label="Check last call action" secondary onPress={check} /><Action label="Retry same call action" secondary onPress={retry} /></>}
        {incoming && <><Action label={'Accept ' + kind + ' call'} disabled={busy || !!pending} onPress={accept} /><Action label="Decline call" danger disabled={busy} onPress={end} /></>}
        {accepted && !live && media.phase !== 'connecting' && !busy && !pending && <>
          <Action label={media.phase === 'idle' ? 'Join accepted call' : 'Reconnect call'} onPress={media.phase === 'idle' ? join : media.retry} />
          {kind === 'video' && media.phase === 'permission' && <Action label="Continue with audio" secondary onPress={media.audioOnly} />}
          {media.phase === 'permission' && Platform.OS !== 'web' && <Action label="Open app permissions" secondary onPress={() => { void Linking.openSettings(); }} />}
        </>}
        {accepted && live && <View style={styles.controls}>
          <Control icon={media.microphone ? Mic : MicOff} label={media.microphone ? 'Mute' : 'Unmute'} selected={!media.microphone} disabled={busy || media.phase !== 'connected'} onPress={media.toggleMicrophone} />
          {video && <Control icon={media.camera ? Video : VideoOff} label="Camera" selected={!media.camera} disabled={busy || media.phase !== 'connected'} onPress={media.toggleCamera} />}
          {Platform.OS !== 'web' && <Control icon={Volume2} label="Speaker" selected={media.speaker} disabled={busy || media.phase !== 'connected'} onPress={media.toggleSpeaker} />}
          <Control icon={PhoneOff} label="End call" danger disabled={busy} onPress={end} />
        </View>}
        {accepted && live && video && <Action label="Continue with audio" secondary disabled={busy || media.phase !== 'connected'} onPress={media.audioOnly} />}
        {accepted && live && media.audioBlocked && <Action label="Play call audio" onPress={media.resumeAudio} />}
        {!incoming && !(accepted && live) && <Action label={terminal || (!call && !pending) ? 'Back to messages' : 'End call'} danger={!terminal && !!call} disabled={busy} onPress={end} />}
        {!incoming && (ringing || accepted) && !(liveVideo && compact) && <AppText style={styles.secondary}>Pull over before interacting. Calls are not recorded.</AppText>}
      </View>
    </SafeAreaView>
  </Modal>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.canvas }, header: { paddingHorizontal: 24, paddingVertical: 12, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8 },
  compactHeader: { paddingVertical: 8, minHeight: 44 },
  videoBody: { flex: 1, minHeight: 0, paddingHorizontal: 16, gap: 8 }, videoHeading: { gap: 2, paddingBottom: 4 },
  videoFooter: { padding: 16, gap: 8 }, compactFooter: { paddingVertical: 8 },
  body: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 }, text: { color: palette.ink },
  avatar: { height: 112, width: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.tint },
  smallAvatar: { height: 88, width: 88, borderRadius: 44 }, smallInitials: { fontSize: 32, lineHeight: 40 },
  initials: { color: palette.canvas }, name: { color: palette.ink, textAlign: 'center', alignSelf: 'stretch' },
  secondary: { color: palette.muted, textAlign: 'center', fontSize: 15, lineHeight: 22 }, badge: { backgroundColor: palette.tint, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  badgeText: { color: palette.canvas, fontSize: 14, lineHeight: 20 }, info: { alignSelf: 'stretch', borderRadius: 16, padding: 16, backgroundColor: palette.tint, gap: 8 }, infoText: { color: palette.canvas },
  route: { gap: 4 }, footer: { padding: 20, gap: 10 }, action: { minHeight: 52, borderRadius: 12, padding: 12, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, control: { flex: 1, minWidth: 52, maxWidth: 88, alignItems: 'center', gap: 8 },
  controlButton: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, controlLabel: { fontSize: 14, lineHeight: 20, color: palette.ink, textAlign: 'center' },
});
