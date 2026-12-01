import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import LockIcon from '../../../assets/figma/lock.svg';
import ArrowIcon from '../../../assets/figma/chevron-right.svg';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { InfoBanner } from '@/components/InfoBanner';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { Screen } from '@/components/Screen';
import { colors, radii, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';

export function SignInScreen() {
  const { colors: palette } = useTheme();
  const router = useRouter();
  const { account, ready, signIn: signInAccount } = useAuth();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const emailError = submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Enter a valid account email.' : undefined;
  const passwordError = submitted && !password ? 'Enter your password.' : undefined;

  useEffect(() => { if (account) router.replace('/account-support'); }, [account, router]);

  async function signIn() {
    if (pending.current || !ready) return;
    setSubmitted(true);
    setNotice(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) return;

    pending.current = true; setBusy(true);
    try {
      const result = await signInAccount(email, password);
      setPassword('');
      if (result.ok) router.replace('/account-support');
      else setNotice(result.message);
    } finally { pending.current = false; setBusy(false); }
  }

  return (
    <Screen
      testID="screen-sign-in"
      title="Welcome back"
      subtitle="Sign in to your campus community"
      onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
      footer={<Button label={busy ? 'Signing in…' : 'Sign in'} onPress={() => void signIn()} disabled={busy || !ready} />}
    >
      <AppText variant="title">{'Good journeys\nstart here.'}</AppText>
      <InfoBanner title="Student access is verified">University review is required before rides and messages unlock.</InfoBanner>
      <GoogleSignInButton onPress={() => setNotice('Google sign-in is temporarily unavailable. Use your provisioned account or contact your university reviewer.')} disabled={busy || !ready} />
      <AppText variant="caption" tone="muted">Or use a staff-provisioned account</AppText>
      <Field label="Account email" placeholder="student.demo@example.edu" value={email} onChangeText={setEmail} error={emailError} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" editable={!busy} />
      <Field label="Password" value={password} onChangeText={setPassword} error={passwordError} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" onSubmitEditing={() => void signIn()} returnKeyType="go" editable={!busy} />
      <Pressable accessibilityRole="button" accessibilityLabel="Need account access?" onPress={() => router.push('/account-support')} disabled={busy} style={[styles.support, { backgroundColor: palette.surface }]}>
        <View style={{ backgroundColor: palette.iconCanvas, borderRadius: 12 }}><LockIcon /></View>
        <View style={styles.supportCopy}>
          <AppText variant="label">Need account access?</AppText>
          <AppText variant="caption" tone="muted">Staff-assisted recovery is available.</AppText>
        </View>
        <View style={{ backgroundColor: palette.iconCanvas, borderRadius: 12 }}><ArrowIcon /></View>
      </Pressable>
      {notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  support: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, minHeight: 74, borderRadius: radii.control, backgroundColor: colors.surface },
  supportCopy: { flex: 1, gap: spacing.xs },
});
