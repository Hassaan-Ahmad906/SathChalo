import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleHelp from 'lucide-react-native/icons/circle-help';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { Screen } from '@/components/Screen';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';

export function SignInScreen() {
  const { colors: palette } = useTheme();
  const router = useRouter();
  const { account, ready, signIn: signInAccount, signInGoogle, googlePending, googleNotice } = useAuth();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const emailError = submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Enter a valid account email.' : undefined;
  const passwordError = submitted && !password ? 'Enter your password.' : undefined;

  useEffect(() => { if (account) router.replace('/home'); }, [account, router]);

  async function signIn() {
    if (pending.current || !ready) return;
    setSubmitted(true);
    setNotice(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) return;

    pending.current = true; setBusy(true);
    try {
      const result = await signInAccount(email, password);
      setPassword('');
      if (!result.ok) setNotice(result.message);
    } finally { pending.current = false; setBusy(false); }
  }

  async function google() {
    if (pending.current || !ready || googlePending) return;
    pending.current = true; setBusy(true); setNotice(null); setPassword('');
    try { const result = await signInGoogle(); if (!result.ok) setNotice(result.message); }
    finally { pending.current = false; setBusy(false); }
  }

  return (
    <Screen
      testID="screen-sign-in"
      title="SathChalo"
      onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
      footer={<Button label={busy ? 'Signing in…' : 'Sign in'} onPress={() => void signIn()} disabled={busy || !ready} />}
    >
      <View style={styles.intro}><AppText variant="title">Welcome back</AppText><AppText tone="muted">Sign in to your campus community.</AppText></View>
      <GoogleSignInButton onPress={() => void google()} disabled={busy || !ready || googlePending} />
      <AppText variant="caption" tone="muted">Use your university .edu.pk Google account.</AppText>
      <View style={styles.divider}><View style={[styles.line, { backgroundColor: palette.line }]} /><AppText variant="caption" tone="muted">or</AppText><View style={[styles.line, { backgroundColor: palette.line }]} /></View>
      <FormCard>
        <Field label="Account email" placeholder="student.demo@example.edu" value={email} onChangeText={setEmail} error={emailError} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" editable={!busy} />
        <Field label="Password" value={password} onChangeText={setPassword} error={passwordError} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" onSubmitEditing={() => void signIn()} returnKeyType="go" editable={!busy} />
      </FormCard>
      <Pressable accessibilityRole="button" accessibilityLabel="Need account access?" onPress={() => router.push('/account-support')} disabled={busy} style={[styles.infoRow, styles.support]}>
        <CircleHelp size={24} color={palette.muted} strokeWidth={1.8} aria-hidden />
        <AppText variant="label" style={styles.rowCopy}>Need account access?</AppText>
        <ChevronRight size={22} color={palette.muted} strokeWidth={1.8} aria-hidden />
      </Pressable>
      <View style={styles.infoRow}>
        <ShieldCheck size={24} color={palette.brandDark} strokeWidth={1.8} aria-hidden />
        <AppText tone="muted" style={styles.rowCopy}>Your private details stay protected.</AppText>
      </View>
      {(notice || googleNotice) && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice || googleNotice}</AppText>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm, paddingBottom: spacing.sm },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  line: { flex: 1, height: 1 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  support: { minHeight: 56 },
  rowCopy: { flex: 1, minWidth: 0 },
});
