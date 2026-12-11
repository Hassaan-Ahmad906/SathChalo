import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { preparePhotoCache } from '@/lib/privacy/photoCache';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Button } from './Button';

export function StartupPrivacyGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    let active = true;
    void preparePhotoCache().then(() => { if (active) setStatus('ready'); })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [attempt]);
  if (status === 'ready') return children;
  return <View style={[styles.container, { backgroundColor: colors.canvas }]}>
    {status === 'loading' ? <ActivityIndicator accessibilityLabel="Preparing SathChalo" color={colors.brand} /> : <>
      <AppText variant="heading">Unable to open SathChalo</AppText>
      <AppText accessibilityRole="alert">Please try again before continuing.</AppText>
      <Button label="Try again" onPress={() => { setStatus('loading'); setAttempt((current) => current + 1); }} />
    </>}
  </View>;
}
const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 } });
