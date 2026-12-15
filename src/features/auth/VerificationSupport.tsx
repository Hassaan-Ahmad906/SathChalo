import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';

type Contact = { name: string; email: string; phone: string; location: string; hours: string };
type Support = { campusName: string | null; universityName: string | null; contacts: Contact[] };
function parse(value: unknown): Support {
  if (!value || typeof value !== 'object') throw Error();
  const r = value as Record<string, unknown>;
  const text = (v: unknown, max: number): string => { if (typeof v !== 'string' || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw Error(); return v; };
  if (!Array.isArray(r.contacts) || r.contacts.length > 20) throw Error();
  return { campusName: r.campusName === null ? null : text(r.campusName, 180), universityName: r.universityName === null ? null : text(r.universityName, 180),
    contacts: r.contacts.map(v => ({ name: text(v.name, 120), email: text(v.email, 254), phone: text(v.phone, 24), location: text(v.location, 180), hours: text(v.hours, 120) })) };
}

export function VerificationSupport() {
  const { client, account } = useAuth(), { colors } = useTheme();
  const [data, setData] = useState<Support | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true; const controller = new AbortController();
    if (!client || !account) return () => { active = false; };
    void client.rpc('get_my_verification_support').abortSignal(controller.signal).then(result => {
      if (!active) return;
      try { if (result.error) throw Error(); setData(parse(result.data)); }
      catch { setError('Support contacts could not be loaded.'); }
      setLoading(false);
    }, () => { if (active) { setError('Support contacts could not be loaded.'); setLoading(false); } });
    return () => { active = false; controller.abort(); };
  }, [client, account, reload]);
  async function contact(value: string) {
    try { await Linking.openURL(value); }
    catch { setError('No app could open this contact. Use the details shown here.'); }
  }
  return <FormCard>
    <AppText variant="heading">University reviewer</AppText>
    {loading && <ActivityIndicator accessibilityLabel="Loading support contacts" color={colors.brand} />}
    {data && <>
      {!!data.campusName && <AppText tone="brandDark" style={{ fontSize: 14, lineHeight: 20 }}>{data.universityName} · {data.campusName}</AppText>}
      {!data.contacts.length && <AppText tone="muted">{data.campusName ? 'Your campus reviewer has not published a support contact yet.' : 'Your reviewer’s contact appears here after you save your student profile.'}</AppText>}
      {data.contacts.map((item, i) => <View key={i} style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 }}>
        <AppText variant="label">{item.name}</AppText>
        {!!item.email && <><AppText selectable>{item.email}</AppText><Button label="Email reviewer" kind="secondary" onPress={() => void contact('mailto:' + encodeURIComponent(item.email) + '?subject=SathChalo%20verification%20support')} /></>}
        {!!item.phone && <><AppText selectable>{item.phone}</AppText><Button label="Call reviewer" kind="secondary" onPress={() => void contact('tel:' + item.phone.replace(/[^+0-9]/g, ''))} /></>}
        {!!item.location && <AppText tone="muted">{item.location}</AppText>}
        {!!item.hours && <AppText tone="muted" style={{ fontSize: 14, lineHeight: 20 }}>{item.hours}</AppText>}
      </View>)}
    </>}
    {!!error && <><AppText accessibilityRole="alert" tone="red">{error}</AppText><Button label="Reload contacts" kind="secondary" onPress={() => { setLoading(true); setError(''); setData(null); setReload(v => v + 1); }} /></>}
  </FormCard>;
}
