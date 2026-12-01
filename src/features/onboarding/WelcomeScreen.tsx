import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import RouteIllustration from '../../../assets/figma/welcome-route.svg';
import ShieldIcon from '../../../assets/figma/shield.svg';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { colors, radii, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

function WelcomeRoute() {
  const { colors: palette } = useTheme();
  const [width, setWidth] = useState(345);
  const height = width * 285 / 345;
  const scale = Math.min(width / 345, height / 285);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Illustrative route to a university campus using public pickup points."
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.map, { height }]}
    >
      <View style={[styles.mapCanvas, { left: (width - 345 * scale) / 2, transform: [{ scale }] }]}>
        <RouteIllustration />
      </View>
      <AppText style={styles.mapLabels}>{'PICKUP AREA                 CAMPUS'}</AppText>
      <View style={[styles.caption, { backgroundColor: palette.surface }]}>
        <AppText variant="caption" tone="muted">Illustrative route · public pickup points</AppText>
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
      subtitle="YOUR CAMPUS. YOUR COMMUNITY."
      footer={<><Button label="Get started" onPress={openSignIn} /><Button label="I have an account" kind="ghost" onPress={openSignIn} /></>}
    >
      <AppText variant="display">{'A better way\nto campus.'}</AppText>
      <AppText tone="muted">{'Share the journey.\nMake the most of your commute.'}</AppText>
      <WelcomeRoute />
      <View style={styles.trust}>
        <View style={{ backgroundColor: palette.iconCanvas, borderRadius: 12 }}><ShieldIcon /></View>
        <AppText variant="label" tone="brandDark" style={styles.trustCopy}>Verified students. Shared journeys.</AppText>
      </View>
      <AppText tone="muted">A carpooling community for university students across Pakistan.</AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: { width: '100%', backgroundColor: colors.tint, borderRadius: radii.card, overflow: 'hidden' },
  mapCanvas: { position: 'absolute', top: 0, left: 0, width: 345, height: 285, transformOrigin: 'top left' },
  mapLabels: { position: 'absolute', top: spacing.md, left: spacing.md, fontFamily: 'Inter_600SemiBold', fontSize: 10, lineHeight: 14, color: colors.muted },
  caption: { position: 'absolute', bottom: 17, left: spacing.md, backgroundColor: colors.surface, borderRadius: radii.control, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  trust: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  trustCopy: { flexShrink: 1 },
});
