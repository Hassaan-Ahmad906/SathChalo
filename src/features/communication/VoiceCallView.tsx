import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import MicIcon from '../../../assets/figma/mic.svg';
import SpeakerIcon from '../../../assets/figma/speaker.svg';
import EndIcon from '../../../assets/figma/end-call.svg';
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
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen} testID="screen-voice-call">
      <StatusBar style="light" />
      <View style={styles.header}>
        <AppText variant="heading" style={styles.white}>Voice call</AppText>
        {preview && <AppText variant="caption" style={styles.muted}>Design preview · no call connected</AppText>}
      </View>
      <View style={styles.identity}>
        <View style={styles.avatar} testID="caller-avatar" accessible accessibilityRole="image" accessibilityLabel={`${callerName}'s avatar`}>
          {photo ? <Image key={avatarUri} source={{ uri: avatarUri }} style={styles.photo} onError={() => setFailedUri(avatarUri)} accessible={false} /> : <AppText variant="display" style={styles.initials}>{initials}</AppText>}
        </View>
        <AppText variant="title" style={styles.caller} testID="caller-name">{callerName}</AppText>
        <AppText style={styles.muted} accessibilityLiveRegion="polite">{status}</AppText>
        <AppText style={styles.trip}>{tripLabel}</AppText>
      </View>
      <View style={styles.controls}>
        <Pressable accessibilityRole="button" accessibilityLabel={muted ? 'Unmute microphone' : 'Mute microphone'} accessibilityState={{ selected: muted }} aria-pressed={muted} onPress={onToggleMute} style={[styles.control, muted && styles.selected]}>
          <MicIcon /><AppText variant="caption" style={styles.white}>{muted ? 'Unmute' : 'Mute'}</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={speaker ? 'Turn off speaker' : 'Turn on speaker'} accessibilityState={{ selected: speaker }} aria-pressed={speaker} onPress={onToggleSpeaker} style={[styles.control, speaker && styles.selected]}>
          <SpeakerIcon /><AppText variant="caption" style={styles.white}>Speaker</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={preview ? 'End preview' : 'End call'} onPress={onEnd} style={[styles.control, styles.end]}>
          <EndIcon /><AppText variant="caption" style={styles.white}>End</AppText>
        </Pressable>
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
  photo: { width: '100%', height: '100%', resizeMode: 'cover' },
  initials: { color: '#075B50' },
  caller: { color: '#FFFFFF', textAlign: 'center', width: '100%' },
  trip: { color: '#D9E8E0', textAlign: 'center', marginTop: spacing.sm },
  controls: { flexDirection: 'row', justifyContent: 'space-evenly', gap: spacing.md, paddingVertical: spacing.lg },
  control: { minWidth: 72, minHeight: 88, maxWidth: 104, flex: 1, borderRadius: 20, backgroundColor: '#24443D', alignItems: 'center', justifyContent: 'center', gap: spacing.md, borderWidth: 1, borderColor: '#355C50' },
  selected: { backgroundColor: '#396B5B', borderColor: '#91E3CC' },
  end: { backgroundColor: '#B33238', borderColor: '#B33238' },
  safety: { color: '#D9E8E0', textAlign: 'center', paddingTop: spacing.sm, paddingBottom: spacing.page },
});
