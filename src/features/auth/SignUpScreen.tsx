import { universitySearchTerms } from '@/features/verification/universitySearch';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { SelectionField } from '@/components/SelectionField';
import { Screen } from '@/components/Screen';
import { loadUniversities, loadCampuses, type University, type Campus } from '@/features/verification/profileRepository';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';

export function SignUpScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { account, client, ready, signInGoogle, googlePending } = useAuth();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [universities, setUniversities] = useState<University[]>([]), [campuses, setCampuses] = useState<Campus[]>([]);
  const [university, setUniversity] = useState(''), [campus, setCampus] = useState('');
  const [loading, setLoading] = useState(!!client), [campusLoading, setCampusLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState(!client), [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    if (!client) return;
    void loadUniversities(client).then(rows => { if (active) setUniversities(rows); })
      .catch(() => { if (active) setDirectoryError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [client, reload]);
  useEffect(() => {
    let active = true;
    if (!client || !university) return;
    void loadCampuses(client, university).then(rows => { if (active) setCampuses(rows); })
      .catch(() => { if (active) setDirectoryError(true); }).finally(() => { if (active) setCampusLoading(false); });
    return () => { active = false; };
  }, [client, university, reload]);
  const validChoice = universities.some(u => u.id === university) && campuses.some(c => c.id === campus && c.university_id === university);

  useEffect(() => { if (account) router.replace('/home'); }, [account, router]);

  async function createAccount() {
    if (pending.current || !ready || googlePending || !validChoice || loading || campusLoading || directoryError) return;
    pending.current = true; setBusy(true); setNotice(null);
    try {
      const result = await signInGoogle({ universityId: university, campusId: campus });
      if (!result.ok) setNotice(result.message);
    } finally { pending.current = false; setBusy(false); }
  }

  return <Screen title="SathChalo" testID="screen-sign-up"
    onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
    footer={<>
      <GoogleSignInButton onPress={() => void createAccount()} disabled={busy || !ready || googlePending || !validChoice || loading || campusLoading || directoryError} />
      <Button label="Use university email" kind="secondary" disabled={busy || googlePending || !validChoice || loading || campusLoading || directoryError}
        onPress={() => router.push({ pathname: '/register', params: { universityId: university, campusId: campus } })} />
      <Button label="I have an account" kind="ghost" disabled={busy || googlePending} onPress={() => router.replace('/sign-in')} />
    </>}>
    <View style={styles.intro}>
      <AppText variant="title">Create account</AppText>
      <AppText tone="muted">Join your campus community.</AppText>
    </View>
    <View style={styles.actions}>
      <SelectionField label="University" value={university} options={universities.map(u => ({ id: u.id, label: u.name, searchTerms: universitySearchTerms(u.name) }))}
        disabled={loading || busy || googlePending} onChange={id => { if (id === university) return; setUniversity(id); setCampus(''); setCampuses([]); setCampusLoading(true); setDirectoryError(false); }} />
      <SelectionField label="Campus" value={campus} options={campuses.map(c => ({ id: c.id, label: c.name + ' · ' + c.city }))}
        disabled={loading || campusLoading || busy || googlePending || !university} onChange={setCampus} />
      {(loading || campusLoading) && <ActivityIndicator accessibilityLabel="Loading options" color={colors.brand} />}
      {directoryError && <><AppText accessibilityRole="alert" tone="red">Campus options are unavailable. Please try again.</AppText><Button label="Try again" kind="ghost" onPress={() => { if (!client) return; setLoading(true); setCampusLoading(!!university); setDirectoryError(false); setReload(n => n + 1); }} /></>}
    </View>
    <AppText variant="caption" tone="brandDark">Use your university .edu.pk email.</AppText>
    {(busy || googlePending) && <ActivityIndicator accessibilityLabel="Connecting to Google" color={colors.brand} />}
    {notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="brandDark">{notice}</AppText>}
  </Screen>;
}

const styles = StyleSheet.create({
  intro: { gap: spacing.sm },
  actions: { gap: spacing.md },
});
