import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform } from 'react-native';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { ownTripProfile, type MemberProfile } from '@/features/staff/workspaceRepository';
import { MemberInsights } from './MemberInsights';
export function TripProfileScreen() {
  const { client, account, ready } = useAuth(), router = useRouter();
  const [data, setData] = useState<MemberProfile | null>(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const active = useRef(false), revision = useRef(0), controller = useRef<AbortController | null>(null);
  const load = useCallback(async () => {
    if (!client || !account || !active.current) return;
    controller.current?.abort(); const abort = new AbortController(); controller.current = abort; const ticket = ++revision.current; setBusy(true); setNotice(''); setData(null);
    const timer = setTimeout(() => abort.abort(), 20000);
    try { const p = await ownTripProfile(client, account.id, abort.signal); if (active.current && ticket === revision.current) setData(p); }
    catch { if (active.current && ticket === revision.current) setNotice('Your ride profile could not be loaded. Try again.'); }
    finally { clearTimeout(timer); if (active.current && ticket === revision.current) setBusy(false); }
  }, [client, account]);
  useFocusEffect(useCallback(() => {
    active.current = true; void load();
    const hide = () => { revision.current++; controller.current?.abort(); setData(null); setBusy(false); };
    const app = AppState.addEventListener('change', s => { if (s === 'active') void load(); else hide(); });
    const visibility = () => { if (document.visibilityState === 'visible') void load(); else hide(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => { active.current = false; hide(); app.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility); };
  }, [load]));
  if (ready && (!client || !account)) return <Redirect href="/sign-in" />;
  return <Screen title="My ride profile" testID="screen-trip-profile" onBack={() => router.dismissTo('/account')}>
    {(!ready || busy) && <ActivityIndicator accessibilityLabel="Loading your ride profile" />}
    {data && <><FormCard><AppText variant="title">{data.name}</AppText><AppText tone="brandDark">{data.studentNo}</AppText><AppText>Student · {data.status}</AppText>{data.driving && <AppText>Driver · {data.driving}</AppText>}</FormCard><MemberInsights profile={data} /></>}
    {!busy && ready && !data && !notice && <FormCard><AppText>Save your university details to start your ride profile.</AppText><Button label="Complete student profile" onPress={() => router.push('/verification/profile')} /></FormCard>}
    {!!notice && <AppText accessibilityRole="alert">{notice}</AppText>}
    <Button label="Refresh ride profile" kind="secondary" disabled={busy || !ready} onPress={() => void load()} />
  </Screen>;
}
