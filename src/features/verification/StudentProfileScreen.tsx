import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { type Campus, type Profile, type University, loadCampuses, loadProfile, saveProfile, unavailableMessage, validateProfile } from './profileRepository';

export function StudentProfileScreen() {
  const { account, client, ready } = useAuth();
  const router = useRouter();
  if (!ready) return <Screen title="Your student profile"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!account || !client) return <Screen title="Your student profile" footer={<Button label="Sign in" onPress={() => router.replace('/sign-in')} />}>
    <InfoBanner title="Sign in to continue">Your student profile is available only to your own account.</InfoBanner>
  </Screen>;
  return <ProfileForm key={account.id} client={client} accountId={account.id} email={account.email ?? ''} />;
}

function ProfileForm({ client, accountId, email }: { client: SupabaseClient; accountId: string; email: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  const [universities, setUniversities] = useState<University[]>([]), [campuses, setCampuses] = useState<Campus[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState(''), [roll, setRoll] = useState('');
  const [university, setUniversity] = useState(''), [campus, setCampus] = useState('');
  const [loading, setLoading] = useState(true), [campusLoading, setCampusLoading] = useState(false);
  const [loadError, setLoadError] = useState(false), [campusError, setCampusError] = useState(false);
  const [busy, setBusy] = useState(false), [attempted, setAttempted] = useState(false), [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const [campusReload, setCampusReload] = useState(0);
  const pending = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    void loadProfile(client, accountId).then((data) => {
      if (!active) return;
      setUniversities(data.universities); setProfile(data.profile);
      setFullName(data.profile?.full_name ?? ''); setRoll(data.profile?.student_no ?? '');
      setCampusLoading(!!data.profile?.university_id);
      setUniversity(data.profile?.university_id ?? ''); setCampus(data.profile?.campus_id ?? '');
    }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, accountId, reload]);
  useEffect(() => {
    let active = true;
    if (!university) return;
    void loadCampuses(client, university).then((data) => { if (active) setCampuses(data); })
      .catch(() => { if (active) setCampusError(true); }).finally(() => { if (active) setCampusLoading(false); });
    return () => { active = false; };
  }, [client, university, campusReload]);
  const editable = !profile || ['draft', 'rejected'].includes(profile.verification_status);
  const draft = { full_name: fullName, student_no: roll, university_id: university, campus_id: campus };
  const errors = validateProfile(draft);
  async function save() {
    if (pending.current || loading || loadError || !editable) return;
    setAttempted(true); setNotice('');
    if (Object.values(errors).some(Boolean) || !campuses.some((row) => row.id === campus && row.university_id === university)) return;
    pending.current = true; setBusy(true);
    try {
      const result = await saveProfile(client, accountId, draft, !!profile);
      if (mounted.current) { setProfile(result); setNotice('Profile saved. Private identity and document verification are still required.'); }
    } catch {
      if (mounted.current) setNotice('Your profile could not be saved. Reload and try again, or contact your university reviewer.');
    } finally { pending.current = false; if (mounted.current) setBusy(false); }
  }
  return <Screen testID="screen-student-profile" title="Your student profile" subtitle="STUDENT VERIFICATION · PROFILE" onBack={() => router.replace('/account-support')} footer={
    loadError || campusError ? <Button label="Try again" onPress={() => {
      setNotice('');
      if (loadError) { setLoading(true); setLoadError(false); setReload((value) => value + 1); }
      else { setCampusLoading(true); setCampusError(false); setCampusReload((value) => value + 1); }
    }} />
      : editable && <Button label={busy ? 'Saving…' : 'Save profile'} disabled={loading || busy || campusLoading || !universities.length || !campuses.some((row) => row.id === campus && row.university_id === university)} onPress={() => void save()} />
  }>
    {loading ? <ActivityIndicator accessibilityLabel="Loading student profile" color={colors.brand} /> : loadError ?
      <InfoBanner title="Profile unavailable">{unavailableMessage}</InfoBanner> : <>
      {!editable && <InfoBanner title={profile?.verification_status === 'pending' ? 'Awaiting university review' : profile?.verification_status === 'verified' ? 'Verified student profile' : 'Profile access restricted'}>
        {profile?.verification_status === 'pending' ? 'Your submitted profile is read-only while your university reviews it.' : 'Contact your university reviewer for changes to this profile.'}
      </InfoBanner>}
      {!universities.length && <InfoBanner title="University setup pending">Your university reviewer must activate the university and campus directory before you can save a profile.</InfoBanner>}
      <Field surface label="Full legal name" value={fullName} onChangeText={(value) => { setFullName(value); setNotice(''); }} maxLength={120} autoComplete="name" editable={editable && !busy} error={attempted ? errors.name : undefined} />
      <Field surface label="University email" value={email} keyboardType="email-address" editable={false} />
      <AppText tone="muted">Reviewed against authorized university records.</AppText>
      <Field surface label="Student / roll number" value={roll} onChangeText={(value) => { setRoll(value); setNotice(''); }} maxLength={64} autoCorrect={false} editable={editable && !busy} error={attempted ? errors.roll : undefined} />
      <SelectionField label="University" options={universities.map((row) => ({ id: row.id, label: row.name }))} value={university} onChange={(value) => { if (value === university) return; setUniversity(value); setCampus(''); setCampuses([]); setCampusError(false); setCampusLoading(true); setNotice(''); }} disabled={!editable || busy || !universities.length} error={attempted ? errors.university : undefined} />
      <SelectionField label="Campus" options={campuses.map((row) => ({ id: row.id, label: `${row.name} · ${row.city}` }))} value={campus} onChange={(value) => { setCampus(value); setNotice(''); }} disabled={!editable || busy || campusLoading || !campuses.length} error={attempted ? errors.campus : undefined} />
      {campusLoading && <ActivityIndicator accessibilityLabel="Loading campuses" color={colors.brand} />}
      {campusError && <AppText accessibilityRole="alert" tone="red">Campuses could not be loaded. Please try again.</AppText>}
      {university && !campusLoading && !campusError && !campuses.length && <AppText tone="muted">No active campus is available for this university yet.</AppText>}
      {notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
    </>}
  </Screen>;
}
