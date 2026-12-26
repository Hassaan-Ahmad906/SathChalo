import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { loadCampuses } from '@/features/verification/profileRepository';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';
import { validCampusChoice } from './campusChoice';
import { resendSignupCode } from './emailSignup';

export function EmailSignupScreen() {
  const router = useRouter(), params = useLocalSearchParams<{ universityId?: string; campusId?: string }>();
  const { client, account, ready, signUpEmail, confirmEmail } = useAuth(), { colors } = useTheme();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState(''), [code, setCode] = useState('');
  const [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [campusReady, setCampusReady] = useState(false);
  const [notice, setNotice] = useState(''), [resendAt, setResendAt] = useState(0), [now, setNow] = useState(Date.now);
  const pending = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (account) router.replace('/home'); }, [account, router]);
  useEffect(() => {
    let active = true;
    const choice = { universityId: params.universityId, campusId: params.campusId };
    if (client && validCampusChoice(choice)) void loadCampuses(client, choice.universityId)
      .then(rows => { if (active) setCampusReady(rows.some(c => c.id === choice.campusId && c.university_id === choice.universityId)); }).catch(() => {});
    return () => { active = false; };
  }, [client, params.universityId, params.campusId]);
  useEffect(() => { if (!sent) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [sent]);
  const choice = { universityId: params.universityId, campusId: params.campusId };
  async function submit(resend = false) {
    if (!client || !ready || pending.current || !campusReady || !validCampusChoice(choice)) return;
    if (!sent && password !== confirmation) { setNotice('Passwords do not match.'); return; }
    if (resend && Date.now() < resendAt) return;
    pending.current = true; setBusy(true); setNotice('');
    try {
      const result = resend ? await resendSignupCode(client, email) : sent ? await confirmEmail(email, code, choice) : await signUpEmail(email, password);
      if (!mounted.current) return;
      setPassword(''); setConfirmation(''); setCode('');
      if (!result.ok) { setNotice(result.message); return; }
      if (!sent || resend) { setSent(true); setResendAt(Date.now() + 60000); setNow(Date.now()); setNotice('Check your university inbox for the confirmation code.'); }
    } finally { pending.current = false; if (mounted.current) setBusy(false); }
  }
  return <Screen testID="screen-email-signup" title="Create account" onBack={() => router.replace('/sign-up')}
    footer={<Button label={busy ? 'Please wait…' : sent ? 'Confirm & continue' : 'Create account'} disabled={busy || !ready || !campusReady} onPress={() => void submit()} />}>
    <AppText variant="title">{sent ? 'Check your inbox' : 'University email'}</AppText>
    {!campusReady ? <><AppText tone="muted">Choose your university and campus to continue.</AppText><Button label="Choose campus" kind="secondary" onPress={() => router.replace('/sign-up')} /></> :
      <View style={{ gap: spacing.lg }}>
        <Field compactText placeholder="Your university email" label="University email" value={email} onChangeText={setEmail} editable={!sent && !busy} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={254} />
        {!sent ? <><AppText variant="caption" tone="brandDark">Your email must end in .edu.pk.</AppText>
          <Field compactText placeholder="Enter your password" label="Password" value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} />
          <Field compactText placeholder="Re-enter your password" label="Confirm password" value={confirmation} onChangeText={setConfirmation} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} />
        </> : <><Field compactText placeholder="Email code" label="Confirmation code" value={code} onChangeText={setCode} editable={!busy} keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} />
          <Button kind="ghost" label={now < resendAt ? `Resend in ${Math.ceil((resendAt - now) / 1000)}s` : 'Resend code'} disabled={busy || now < resendAt} onPress={() => void submit(true)} />
          <Button kind="ghost" label="Use another email" disabled={busy} onPress={() => { setSent(false); setEmail(''); setCode(''); setNotice(''); }} />
        </>}
      </View>}
    {busy && <ActivityIndicator accessibilityLabel="Please wait" color={colors.brand} />}
    {!!notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
  </Screen>;
}
