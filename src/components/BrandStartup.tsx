import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Wordmark from '../../assets/branding/sathchalo/forward-wordmark.svg';

export function BrandStartup({ ready, onFinished }: { ready: boolean; onFinished: () => void }) {
  const [opacity] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!ready) return;
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active) return;
      if (reduced) { onFinished(); return; }
      scale.setValue(0.96);
      animation = Animated.sequence([
        Animated.timing(scale, { toValue: 1, duration: 240, useNativeDriver: Platform.OS !== 'web' }),
        Animated.delay(150),
        Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: Platform.OS !== 'web' }),
      ]);
      animation.start(({ finished }) => { if (active && finished) onFinished(); });
    }).catch(() => { if (active) onFinished(); });
    return () => { active = false; animation?.stop(); };
  }, [ready, onFinished, opacity, scale]);
  return <View style={styles.screen} testID="screen-brand-startup">
    <StatusBar style="light" />
    <Animated.View accessible accessibilityRole="image" accessibilityLabel="Starting SathChalo" style={[styles.logo, { opacity, transform: [{ scale }] }]}>
      <View style={styles.artwork}><Wordmark /></View>
    </Animated.View>
  </View>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#070E0C', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 240, height: 91.2 },
  artwork: { position: 'absolute', width: 400, height: 152, transform: [{ scale: 0.6 }], transformOrigin: 'top left' },
});
