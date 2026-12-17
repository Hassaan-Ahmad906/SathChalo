import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import Mic from 'lucide-react-native/icons/mic';
import MicOff from 'lucide-react-native/icons/mic-off';
import PhoneOff from 'lucide-react-native/icons/phone-off';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { AppText } from '@/components/AppText';
import { spacing } from '@/theme/tokens';

type Props = {
  callerName: string;
  initials: string;
  avatarUri?: string;
  status: string;
  tripLabel: string;
  muted: boolean;
  speaker: boolean;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onEnd: () => void;
  preview?: boolean;
};

export function VoiceCallView({ callerName, initials, avatarUri, status, tripLabel, muted, speaker, onToggleMute, onToggleSpeaker, onEnd, preview = false }: Props) {
  const [failedUri, setFailedUri] = useState<string>();
  const photo = avatarUri?.startsWith('https://') && failedUri !== avatarUri;
  const Microphone = muted ? MicOff : Mic;
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen} testID="screen-voice-call">
      <StatusBar style="light" />
      <View style={styles.header}>
        <AppText variant="heading" style={styles.white}>Voice call</AppText>
        {preview && <AppText variant="caption" style={styles.muted}>Design preview · no call connected</AppText>}
      </View>
      <View style={styles.identity}>
        <View style={styles.avatar} testID="caller-avatar" accessible accessibilityRole="image" accessibilityLabel={`${callerName}'s avatar`}>
          {photo ? <Image key={avatarUri} source={{ uri: avatarUri }} style={styles.photo} resizeMode="contain" onError={() => setFailedUri(avatarUri)} accessible={false} /> : <AppText variant="display" style={styles.initials}>{initials}</AppText>}
        </View>
        <AppText variant="title" style={styles.caller} testID="caller-name">{callerName}</AppText>
        <AppText style={styles.muted} accessibilityLiveRegion="polite">{status}</AppText>
        <AppText style={styles.trip}>{tripLabel}</AppText>
      </View>
      <View style={styles.controls}>
        <View style={styles.controlGroup}><Pressable accessibilityRole="button" accessibilityLabel={muted ? 'Unmute microphone' : 'Mute microphone'} accessibilityState={{ selected: muted }} aria-pressed={muted} onPress={onToggleMute} style={[styles.control, muted && styles.selected]}>
          <Microphone size={24} color="#FFFFFF" strokeWidth={1.8} aria-hidden />
        </Pressable><AppText variant="caption" style={styles.white}>{muted ? 'Unmute' : 'Mute'}</AppText></View>
        <View style={styles.controlGroup}><Pressable accessibilityRole="button" accessibilityLabel={speaker ? 'Turn off speaker' : 'Turn on speaker'} accessibilityState={{ selected: speaker }} aria-pressed={speaker} onPress={onToggleSpeaker} style={[styles.control, speaker && styles.selected]}>
          <Volume2 size={24} color="#FFFFFF" strokeWidth={1.8} aria-hidden />
        </Pressable><AppText variant="caption" style={styles.white}>Speaker</AppText></View>
        <View style={styles.controlGroup}><Pressable accessibilityRole="button" accessibilityLabel={preview ? 'End preview' : 'End call'} onPress={onEnd} style={[styles.control, styles.end]}>
          <PhoneOff size={24} color="#FFFFFF" strokeWidth={1.8} aria-hidden />
        </Pressable><AppText variant="caption" style={styles.white}>End</AppText></View>
      </View>
      <AppText style={styles.safety}>Pull over before interacting.{ '\n' }Calls are not recorded.</AppText>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#102F2B', paddingHorizontal: spacing.page },
  header: { paddingTop: spacing.lg, gap: spacing.sm },
  white: { color: '#FFFFFF' },
  muted: { color: '#BDD2CA', textAlign: 'center' },
  identity: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.page },
  avatar: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#E3F4ED', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  photo: { width: 76, height: 76 },
  initials: { color: '#075B50' },
  caller: { color: '#FFFFFF', textAlign: 'center', width: '100%' },
  trip: { color: '#D9E8E0', textAlign: 'center', marginTop: spacing.sm },
  controls: { flexDirection: 'row', justifyContent: 'space-evenly', gap: spacing.md, paddingVertical: spacing.lg },
  controlGroup: { alignItems: 'center', gap: spacing.md },
  control: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#24443D', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#355C50' },
  selected: { backgroundColor: '#396B5B', borderColor: '#91E3CC' },
  end: { backgroundColor: '#B33238', borderColor: '#B33238' },
  safety: { color: '#D9E8E0', textAlign: 'center', paddingTop: spacing.sm, paddingBottom: spacing.page },
});
