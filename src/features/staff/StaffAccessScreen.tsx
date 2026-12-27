import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SvgXml } from 'react-native-svg';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { SetupKey } from './SetupKey';
import { RecoveryCard } from './RecoveryCard';
import { enrollStaffAuthenticator, getStaffSnapshot, restartIncompleteAuthenticator, StaffAccessError, verifyStaffAuthenticator, type AuthenticatorEnrollment, type StaffSnapshot } from './staffAccessRepository';

const roleLabels = { university_admin: 'University reviewer', coordinator: 'Campus coordinator', system_admin: 'System administrator' };
export function StaffAccessScreen() {
  const { ready, account, client } = useAuth();
  const router = useRouter();
  if (!ready) return <Screen title="Staff access"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!account || !client) return <Screen title="Staff access" footer={<Button label="Sign in" onPress={() => router.replace('/sign-in')} />}>
    <InfoBanner title="Sign in to continue">Use your provisioned staff account.</InfoBanner>
  </Screen>;
  return <StaffAccessForm key={account.id} client={client} accountId={account.id} />;
}

function StaffAccessForm({ client, accountId }: { client: SupabaseClient; accountId: string }) {
  const router = useRouter();
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const { colors } = useTheme();
  const [snapshot, setSnapshot] = useState<StaffSnapshot | null>(null);
  const [enrollment, setEnrollment] = useState<AuthenticatorEnrollment | null>(null);
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false), active = useRef(false), revision = useRef(0), operationTicket = useRef(0);
  useFocusEffect(useCallback(() => {
    active.current = true;
    const generation = ++revision.current;
    void getStaffSnapshot(client, accountId).then((data) => { if (active.current && generation === revision.current) setSnapshot(data); })
      .catch(() => { if (active.current && generation === revision.current) setNotice('Staff access could not be loaded. Please try again.'); });
    return () => { active.current = false; revision.current++; operationTicket.current++; pending.current = false; setBusy(false); setEnrollment(null); setCode(''); setSnapshot(null); setNotice(''); };
  }, [client, accountId]));

  async function perform(operation: (isCurrent: () => boolean) => Promise<void>) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setNotice('');
    const generation = revision.current;
    const ticket = ++operationTicket.current;
    const isCurrent = () => active.current && generation === revision.current && ticket === operationTicket.current;
    try { await operation(isCurrent); }
    catch (error) { if (isCurrent()) setNotice(error instanceof StaffAccessError ? error.message : 'Staff access is unavailable. Please try again.'); }
    finally { if (ticket === operationTicket.current) { pending.current = false; if (isCurrent()) setBusy(false); } }
  }
  const refresh = () => perform(async (isCurrent) => {
    const data = await getStaffSnapshot(client, accountId);
    if (isCurrent()) { setEnrollment(null); setCode(''); setSnapshot(data); }
  });
  const setup = (restart: boolean) => perform(async (isCurrent) => {
    if (restart) await restartIncompleteAuthenticator(client, accountId, snapshot?.pendingFactorIds ?? []);
    const data = await enrollStaffAuthenticator(client, accountId);
    if (isCurrent()) { setEnrollment(data); setCode(''); }
  });
  const verify = () => perform(async (isCurrent) => {
    const factorId = enrollment?.id ?? snapshot?.factorId;
    if (!factorId) return;
    const data = await verifyStaffAuthenticator(client, accountId, factorId, code);
    if (isCurrent()) { setEnrollment(null); setCode(''); setSnapshot(data); }
  });
  const confirmed = !!snapshot?.confirmed;
  const assigned = !!snapshot?.assignments.length;
  const needsCode = assigned && !confirmed && !!(enrollment || snapshot?.factorId);
  const leave = () => { if (!pending.current) { if (resume === 'workflow' && router.canGoBack()) router.back(); else router.dismissTo('/home'); } };
  return <Screen testID="screen-staff-access" title={confirmed ? 'Staff workspace' : 'Confirm staff access'} onBack={leave}
    footer={snapshot && (confirmed || !assigned) ? <Button label="Refresh access" disabled={busy} onPress={() => void refresh()} />
      : needsCode ? <Button label={busy ? 'Verifying…' : 'Verify & enter workspace'} disabled={busy || !/^\d{6}$/.test(code)} onPress={() => void verify()} />
        : snapshot ? <Button label={busy ? 'Please wait…' : snapshot.pendingFactorIds.length ? 'Restart incomplete setup' : 'Set up authenticator'} disabled={busy} onPress={() => void setup(snapshot.pendingFactorIds.length > 0)} />
          : notice ? <Button label="Try again" disabled={busy} onPress={() => void refresh()} /> : undefined}>
    {!snapshot && !notice && <ActivityIndicator accessibilityLabel="Checking staff access" color={colors.brand} />}
    {snapshot && !assigned && <InfoBanner title="Staff assignment required">Your university must assign this account a staff role before you can continue.</InfoBanner>}
    {assigned && !confirmed && <>
      <AppText variant="title">One more step{`\n`}to your workspace.</AppText>
      {enrollment && <FormCard>
        <AppText variant="label">Add SathChalo to your authenticator</AppText>
        {enrollment.qr && <View accessible accessibilityRole="image" accessibilityLabel="Private authenticator setup QR" style={styles.qr}><SvgXml xml={enrollment.qr} width={216} height={216} onError={() => { /* Manual setup remains available; never log QR content. */ }} /></View>}
        <SetupKey key={enrollment.id} secret={enrollment.secret} />
        <AppText tone="muted">Keep this key private. Enter the current six-digit code below to finish setup.</AppText>
      </FormCard>}
      {!enrollment && !snapshot.factorId && <InfoBanner title={snapshot.pendingFactorIds.length ? 'Incomplete setup' : 'Protect your staff account'}>
        {snapshot.pendingFactorIds.length ? 'Restarting removes only your incomplete SathChalo setup. Verified authenticators are kept.' : 'Set up a TOTP authenticator before opening your assigned workspace.'}
      </InfoBanner>}
      {needsCode && <Field surface label="Authenticator code" placeholder="000 000" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} autoComplete="off" autoCorrect={false} editable={!busy} onSubmitEditing={() => { if (code.length === 6) void verify(); }} />}
      <InfoBanner title="Privileged access is audited">Your campus scope and assigned role determine which evidence and actions are available.</InfoBanner>
      <RecoveryCard disabled={busy} onPress={() => router.dismissTo('/account-support')} />
    </>}
    {confirmed && <>
      <InfoBanner title="Authenticator verified">Your assigned roles determine the actions available to this staff session.</InfoBanner>
      <AppText variant="title">{snapshot.assignments.some(a => a.role === 'system_admin') ? 'Administrator portal' : snapshot.assignments.some(a => a.role === 'coordinator') ? 'Coordinator portal' : 'Reviewer portal'}</AppText>
      <FormCard><AppText variant="heading">University workspace</AppText>
        <Button label="University operations" onPress={() => router.push('/staff/operations')} />
        <Button label="Member directory" kind="secondary" onPress={() => router.push('/staff/members')} />
        {snapshot.assignments.some(a => a.role === 'coordinator' || a.role === 'system_admin') && <Button label="Campus team" kind="secondary" onPress={() => router.push('/staff/team')} />}
      </FormCard>
      {resume === 'workflow' && <Button label="Resume staff task" onPress={() => router.back()} />}
      {snapshot.assignments.some((assignment) => assignment.role === 'university_admin') && <Button label="Review student applications" onPress={() => router.push('/staff/review')} />}
      {snapshot.assignments.some((assignment) => assignment.role === 'university_admin') && <Button label="Review driver applications" onPress={() => router.push('/staff/driver-review')} />}
      {snapshot.assignments.some((assignment) => assignment.role === 'university_admin') && <Button label="Reports & appeals" onPress={() => router.push('/staff/moderation')} />}
      {snapshot.assignments.some((assignment) => assignment.role === 'university_admin') && <Button label="Reviewer contact" onPress={() => router.push('/staff/support')} />}
      {!snapshot.assignments.some(a => a.role === 'university_admin') && <Button label="Support contact" kind="secondary" onPress={() => router.push('/staff/support')} />}
      {!snapshot.assignments.some(a => a.role === 'university_admin') && <Button label="Reports & appeals" kind="secondary" onPress={() => router.push('/staff/moderation')} />}
      {snapshot.assignments.some((assignment) => ['university_admin', 'coordinator'].includes(assignment.role)) && <Button label="Campus overview" onPress={() => router.push('/staff/campus')} />}
      {snapshot.assignments.some(a => a.role === 'system_admin') && !snapshot.assignments.some(a => ['university_admin', 'coordinator'].includes(a.role)) && <Button label="Campus overview" kind="secondary" onPress={() => router.push('/staff/campus')} />}
      {snapshot.assignments.some((assignment) => assignment.role === 'system_admin') && <Button label="Staff & activity" onPress={() => router.push('/staff/system')} />}
      <AppText variant="heading">Your staff assignments</AppText>
      {snapshot.assignments.map((assignment) => <FormCard key={assignment.id}>
        <AppText variant="label">{roleLabels[assignment.role]}</AppText>
        {!!assignment.campusName && <AppText>{assignment.campusName}</AppText>}
        {!!assignment.universityName && <AppText tone="muted">{assignment.universityName}</AppText>}
      </FormCard>)}
    </>}
    {!!notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="red">{notice}</AppText>}
    {busy && <ActivityIndicator accessibilityLabel="Checking authenticator" color={colors.brand} />}
  </Screen>;
}
const styles = StyleSheet.create({ qr: { alignSelf: 'center', backgroundColor: '#ffffff', padding: 12, borderRadius: 12 } });
