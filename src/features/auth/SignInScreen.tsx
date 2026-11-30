import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import LockIcon from '../../../assets/figma/lock.svg';
import ArrowIcon from '../../../assets/figma/chevron-right.svg';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { colors, radii, spacing } from '@/theme/tokens';
import { useCompactLayout } from '@/theme/useCompactLayout';

export function SignInScreen() {
  const compact = useCompactLayout();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const emailError = submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Enter a valid account email.' : undefined;
  const passwordError = submitted && !password ? 'Enter your password.' : undefined;

  function signIn() {
    setSubmitted(true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) return;

    // Auth integration is the next slice. Never create a local verified session.
    setNotice('Sign-in is temporarily unavailable. Please try again later.');
  }

  return (
    <Screen
      testID="screen-sign-in"
      title="Welcome back"
      subtitle="Sign in to your campus community"
      onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
      footer={<Button label="Sign in" onPress={signIn} />}
    >
      <AppText variant={compact ? 'heading' : 'title'}>{compact ? 'Good journeys start here.' : 'Good journeys\nstart here.'}</AppText>
      <InfoBanner title="Student access is verified" compact={compact}>{compact ? 'University review is required before rides and messages unlock.' : 'Signing in creates your account. University review is required before rides and messages unlock.'}</InfoBanner>
      <Button label="Continue with Google" kind="secondary" onPress={() => setNotice('Sign-in is temporarily unavailable. Please try again later.')} />
      <AppText variant="caption" tone="muted">Or use a staff-provisioned account</AppText>
      <Field label="Account email" placeholder="student.demo@example.edu" value={email} onChangeText={setEmail} error={emailError} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <Field label="Password" value={password} onChangeText={setPassword} error={passwordError} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" onSubmitEditing={signIn} returnKeyType="go" />
      <Pressable accessibilityRole="button" accessibilityLabel="Need account access?" onPress={() => setNotice('Contact an authorized university reviewer for account access or recovery.')} style={[styles.support, compact && styles.compactSupport]}>
        <LockIcon />
        <View style={styles.supportCopy}>
          <AppText variant="label">Need account access?</AppText>
          {!compact && <AppText variant="caption" tone="muted">Staff-assisted recovery is available.</AppText>}
        </View>
        <ArrowIcon />
      </Pressable>
      {notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  support: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, minHeight: 74, borderRadius: radii.control, backgroundColor: colors.surface },
  compactSupport: { minHeight: 48, padding: spacing.sm, gap: spacing.sm },
  supportCopy: { flex: 1, gap: spacing.xs },
});
