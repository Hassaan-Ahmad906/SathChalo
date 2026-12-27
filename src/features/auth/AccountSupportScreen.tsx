import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { useAuth } from './AuthProvider';
import { validateNewPassword } from './passwordPolicy';
import { VerificationSupport } from './VerificationSupport';

export function AccountSupportScreen() {
  const router = useRouter();
  const { account, ready, changePassword, signOut } = useAuth();
  const passwordAccount = account && account.provider !== 'google';
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const pending = useRef(false);
  const errors = validateNewPassword(password, confirmation, currentPassword);

  async function updatePassword() {
    if (pending.current) return;
    setNotice(null);
    if (!account) { setNotice('Sign in with your temporary password before changing it.'); return; }
    setSubmitted(true);
    if (!currentPassword || !errors.valid) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await changePassword(currentPassword, password);
      setNotice(result.ok ? 'Your password has been updated.' : result.message);
      setCurrentPassword(''); setPassword(''); setConfirmation(''); setSubmitted(false);
    } finally { pending.current = false; setBusy(false); }
  }
  async function returnToSignIn() {
    if (pending.current) return;
    pending.current = true; setBusy(true);
    try {
      const result = await signOut();
      setCurrentPassword(''); setPassword(''); setConfirmation('');
      if (result.ok) router.replace('/sign-in');
      else setNotice(result.message);
    } finally { pending.current = false; setBusy(false); }
  }

  return <Screen testID="screen-account-support" title="Account support" appearance={false} onBack={() => router.replace(account ? '/account' : '/sign-in')} footer={<>
    {passwordAccount && passwordOpen && <Button label={busy ? 'Please wait…' : 'Update password'} onPress={() => void updatePassword()} disabled={busy || !ready} />}
    <Button label={account ? 'Sign out' : 'Return to sign in'} kind="secondary" onPress={() => void returnToSignIn()} disabled={busy || !ready} />
  </>}>
    {account && <VerificationSupport key={account.id} />}
    {account ? <FormCard><AppText variant="heading">Account signed in</AppText><AppText tone="muted">{account.email}</AppText>{!passwordAccount && <AppText variant="caption" tone="muted">Google manages your Google password.</AppText>}</FormCard> : <InfoBanner title="Contact your university reviewer">For verification or account access, contact your university reviewer.</InfoBanner>}
    {passwordAccount && <Button label={passwordOpen ? 'Hide password settings' : 'Change password'} kind="secondary" onPress={() => { setPasswordOpen(v => !v); setCurrentPassword(''); setPassword(''); setConfirmation(''); setSubmitted(false); }} />}
    {passwordAccount && passwordOpen && <FormCard>
      <AppText variant="heading">Change password</AppText>
      <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" editable={!busy} error={submitted && !currentPassword ? 'Enter your current password.' : undefined} />
      <Field label="New password" placeholder="Use at least 12 characters" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={128} editable={!busy} error={submitted ? errors.passwordError : undefined} />
      <Field label="Confirm new password" placeholder="Repeat your new password" value={confirmation} onChangeText={setConfirmation} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={128} editable={!busy} error={submitted ? errors.confirmationError : undefined} onSubmitEditing={() => void updatePassword()} />
    </FormCard>}
    {notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
  </Screen>;
}
