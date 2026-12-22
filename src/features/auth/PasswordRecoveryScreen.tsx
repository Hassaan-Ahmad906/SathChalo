import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { createAppAuthClient } from '@/lib/supabase/client';
import { spacing } from '@/theme/tokens';
import { requestPasswordRecovery, completePasswordRecovery } from './passwordRecovery';

export function PasswordRecoveryScreen() {
  const router = useRouter();
  const [email, setEmail] = useState(''), [code, setCode] = useState(''), [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('');
  const [sent, setSent] = useState(false), [done, setDone] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [resendAt, setResendAt] = useState(0), [now, setNow] = useState(Date.now);
  const pending = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (!sent || done) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [sent, done]);
  async function submit(resend = false) {
    if (pending.current || (resend && Date.now() < resendAt)) return;
    if (sent && !resend && password !== confirmation) { setNotice('Passwords do not match.'); return; }
    const client = createAppAuthClient({ transient: true });
    if (!client) { setNotice('Reset is temporarily unavailable. Please try again later.'); return; }
    pending.current = true; setBusy(true); setNotice('');
    try {
      const result = !sent || resend ? await requestPasswordRecovery(client, email) : await completePasswordRecovery(client, email, code, password);
      if (!mounted.current) return;
      setPassword(''); setConfirmation(''); setCode('');
      if (!result.ok) { setNotice(result.message); return; }
      if (!sent || resend) { setSent(true); setResendAt(Date.now() + 60000); setNow(Date.now()); setNotice('If this account can reset its password, a code will arrive in its university inbox.'); }
      else { setDone(true); setEmail(''); setNotice('Password changed. Sign in with your new password.'); }
    } finally { pending.current = false; if (mounted.current) setBusy(false); }
  }
  return <Screen title="Reset password" testID="screen-password-recovery" onBack={() => router.canGoBack() ? router.back() : router.replace('/sign-in')}
    footer={<Button label={done ? 'Back to sign in' : busy ? 'Please wait…' : sent ? 'Change password' : 'Send reset code'} disabled={busy} onPress={() => done ? router.replace('/sign-in') : void submit()} />}>
    <AppText variant="title">{done ? 'Password updated' : sent ? 'Check your inbox' : 'Forgot your password?'}</AppText>
    {!done && <View style={{ gap: spacing.lg }}>
      <Field label="University email" value={email} onChangeText={setEmail} editable={!sent && !busy} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={254} />
      {sent && <><Field label="Reset code" value={code} onChangeText={setCode} editable={!busy} keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} />
        <Field label="New password" value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} />
        <Field label="Confirm password" value={confirmation} onChangeText={setConfirmation} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} />
        <Button kind="ghost" label={now < resendAt ? `Resend in ${Math.ceil((resendAt - now) / 1000)}s` : 'Resend code'} disabled={busy || now < resendAt} onPress={() => void submit(true)} />
      </>}
    </View>}
    {busy && <ActivityIndicator accessibilityLabel="Please wait" />}
    {!!notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
  </Screen>;
}
