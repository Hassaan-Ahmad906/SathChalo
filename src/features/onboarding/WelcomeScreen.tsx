import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import RouteIllustration from '../../../assets/figma/welcome-route.svg';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { colors, radii, spacing } from '@/theme/tokens';
import { elevation } from '@/theme/elevation';
import { useTheme } from '@/theme/ThemeProvider';

function WelcomeRoute() {
  const [width, setWidth] = useState(345);
  const height = width * 285 / 345;
  const scale = Math.min(width / 345, height / 285);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Illustrative route to a university campus using public pickup points."
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.map, elevation.card, { height }]}
    >
      <View style={[styles.mapCanvas, { left: (width - 345 * scale) / 2, transform: [{ scale }] }]}>
        <RouteIllustration />
      </View>
    </View>
  );
}

export function WelcomeScreen() {
  const { colors: palette } = useTheme();
  const router = useRouter();
  const openSignIn = () => router.push('/sign-in');

  return (
    <Screen
      testID="screen-welcome"
      title="SathChalo"
      footer={<><Button label="Get started" onPress={() => router.push('/sign-up')} /><Button label="I have an account" kind="ghost" onPress={openSignIn} /></>}
    >
      <AppText variant="display">{'A better way\nto campus.'}</AppText>
      <AppText tone="muted">Share your commute with university students across Pakistan.</AppText>
      <WelcomeRoute />
      <View style={styles.trust}>
        <ShieldCheck size={24} strokeWidth={1.8} color={palette.brandDark} aria-hidden />
        <AppText variant="label" tone="brandDark" style={styles.trustCopy}>Verified students. Shared journeys.</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: { width: '100%', backgroundColor: colors.tint, borderRadius: radii.card },
  mapCanvas: { position: 'absolute', top: 0, left: 0, width: 345, height: 285, transformOrigin: 'top left' },
  trust: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  trustCopy: { flexShrink: 1 },
});
