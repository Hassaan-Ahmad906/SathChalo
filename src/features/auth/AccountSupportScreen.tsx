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
import { StaffEntry } from '@/features/staff/StaffEntry';

export function AccountSupportScreen() {
  const router = useRouter();
  const { account, ready, changePassword, signOut } = useAuth();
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
      setNotice(result.ok ? 'Password updated. University verification is still required before using rides or messages.' : result.message);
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

  return <Screen testID="screen-account-support" title="Account support" onBack={() => router.replace(account ? '/' : '/sign-in')} footer={<>
    {account && <Button label={busy ? 'Please wait…' : 'Change temporary password'} onPress={() => void updatePassword()} disabled={busy || !ready} />}
    <Button label={account ? 'Sign out' : 'Return to sign in'} kind="secondary" onPress={() => void returnToSignIn()} disabled={busy || !ready} />
  </>}>
    <InfoBanner
      title={account ? 'Account signed in' : 'Contact your university reviewer'}
      detail={account ? account.email : 'Use the official university support channel supplied by your project coordinator.'}
    >
      {account ? 'Your account is authenticated. Student and driver access still require separate university approval.' : 'Staff confirm your identity before provisioning an account or helping with recovery.'}
    </InfoBanner>
    {account && <Button label="Student verification" kind="secondary" onPress={() => router.push('/verification/profile')} disabled={busy || !ready} />}
    {account && <StaffEntry disabled={busy || !ready} />}
    {account && <FormCard>
      <AppText variant="heading">Change password</AppText>
      <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" editable={!busy} error={submitted && !currentPassword ? 'Enter your current password.' : undefined} />
      <Field label="New password" placeholder="Use at least 12 characters" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={128} editable={!busy} error={submitted ? errors.passwordError : undefined} />
      <Field label="Confirm new password" placeholder="Repeat your new password" value={confirmation} onChangeText={setConfirmation} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={128} editable={!busy} error={submitted ? errors.confirmationError : undefined} onSubmitEditing={() => void updatePassword()} />
      {notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
    </FormCard>}
    {!account && notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
  </Screen>;
}
