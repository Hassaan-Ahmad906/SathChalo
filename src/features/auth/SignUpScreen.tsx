import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import UserRoundPlus from 'lucide-react-native/icons/user-round-plus';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { Screen } from '@/components/Screen';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';

export function SignUpScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { account, ready, signInGoogle, googlePending } = useAuth();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { if (account) router.replace('/home'); }, [account, router]);

  async function createAccount() {
    if (pending.current || !ready || googlePending) return;
    pending.current = true; setBusy(true); setNotice(null);
    try {
      const result = await signInGoogle();
      if (!result.ok) setNotice(result.message);
    } finally { pending.current = false; setBusy(false); }
  }

  return <Screen title="SathChalo" testID="screen-sign-up"
    onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
    footer={<Button label="I have an account" kind="ghost" disabled={busy || googlePending} onPress={() => router.replace('/sign-in')} />}>
    <View style={styles.intro}>
      <View style={[styles.icon, { backgroundColor: colors.tint }]}><UserRoundPlus size={32} color={colors.brandDark} strokeWidth={1.8} aria-hidden /></View>
      <AppText variant="title">Create account</AppText>
      <AppText tone="muted">Join your campus community.</AppText>
    </View>
    <View style={styles.actions}>
      <GoogleSignInButton onPress={() => void createAccount()} disabled={busy || !ready || googlePending} />
      <AppText variant="caption" tone="brandDark">Use your university .edu.pk Google account.</AppText>
    </View>
    {(busy || googlePending) && <ActivityIndicator accessibilityLabel="Connecting to Google" color={colors.brand} />}
    {notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
  </Screen>;
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm, paddingBottom: spacing.lg },
  icon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  actions: { gap: spacing.md },
});
