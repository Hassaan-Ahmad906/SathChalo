import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuth } from './AuthProvider';

type StaffRole = 'university_admin' | 'coordinator' | 'system_admin';
const roles: Record<StaffRole, string> = { university_admin: 'University reviewer', coordinator: 'Campus coordinator', system_admin: 'System administrator' };
type Contact = { name: string; email: string; phone: string; location: string; hours: string; role: StaffRole };
type Support = { campusName: string | null; universityName: string | null; contacts: Contact[]; handledBy: StaffRole | null; notices: { action: string; reason: string; createdAt: string }[] };
function parse(value: unknown): Support {
  if (!value || typeof value !== 'object') throw Error();
  const r = value as Record<string, unknown>;
  const text = (v: unknown, max: number): string => { if (typeof v !== 'string' || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw Error(); return v; };
  if (!Array.isArray(r.contacts) || r.contacts.length > 20) throw Error();
  const role = (v: unknown): StaffRole => { if (typeof v !== 'string' || !Object.hasOwn(roles, v)) throw Error(); return v as StaffRole; };
  if (r.notices !== undefined && (!Array.isArray(r.notices) || r.notices.length > 10)) throw Error();
  return { campusName: r.campusName === null ? null : text(r.campusName, 180), universityName: r.universityName === null ? null : text(r.universityName, 180),
    handledBy: r.handledBy == null ? null : role(r.handledBy), notices: ((r.notices ?? []) as Record<string, unknown>[]).map(v => { const createdAt = text(v.createdAt, 40); if (!Number.isFinite(Date.parse(createdAt)) || !['suspend', 'restore', 'revoke_driver', 'allow_driver_reapply'].includes(String(v.action))) throw Error(); return { action: String(v.action), reason: text(v.reason, 1000), createdAt }; }),
    contacts: r.contacts.map(v => ({ name: text(v.name, 120), email: text(v.email, 254), phone: text(v.phone, 24), location: text(v.location, 180), hours: text(v.hours, 120), role: v.role === undefined ? 'university_admin' : role(v.role) })) };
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
    <AppText variant="heading">University support</AppText>
    {loading && <ActivityIndicator accessibilityLabel="Loading support contacts" color={colors.brand} />}
    {data && <>
      {!!data.campusName && <AppText tone="brandDark" style={{ fontSize: 14, lineHeight: 20 }}>{data.universityName} · {data.campusName}</AppText>}
      {data.handledBy && <AppText tone="muted">Requests handled by: {roles[data.handledBy]}</AppText>}
      {!data.contacts.length && <AppText tone="muted">{data.campusName ? 'Your university team has not published a support contact yet.' : 'University contacts appear after you save your student profile.'}</AppText>}
      {data.contacts.map((item, i) => <View key={i} style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 }}>
        <AppText variant="label">{item.name}</AppText>
        <AppText variant="caption" tone="brandDark">{roles[item.role]}</AppText>
        {!!item.email && <><AppText selectable>{item.email}</AppText><Button label={item.role === 'university_admin' ? 'Email reviewer' : item.role === 'coordinator' ? 'Email coordinator' : 'Email administrator'} kind="secondary" onPress={() => void contact('mailto:' + encodeURIComponent(item.email) + '?subject=SathChalo%20verification%20support')} /></>}
        {!!item.phone && <><AppText selectable>{item.phone}</AppText><Button label={item.role === 'university_admin' ? 'Call reviewer' : item.role === 'coordinator' ? 'Call coordinator' : 'Call administrator'} kind="secondary" onPress={() => void contact('tel:' + item.phone.replace(/[^+0-9]/g, ''))} /></>}
        {!!item.location && <AppText tone="muted">{item.location}</AppText>}
        {!!item.hours && <AppText tone="muted" style={{ fontSize: 14, lineHeight: 20 }}>{item.hours}</AppText>}
      </View>)}
      {data.notices.slice(0, 3).map((n, i) => <View key={i} style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 }}><AppText variant="label">{({ suspend: 'Account access restricted', restore: 'Account restriction lifted', revoke_driver: 'Driver access revoked', allow_driver_reapply: 'Driver reapplication available' } as Record<string, string>)[n.action]}</AppText><AppText>{n.reason}</AppText></View>)}
    </>}
    {!!error && <><AppText accessibilityRole="alert" tone="red">{error}</AppText><Button label="Reload contacts" kind="secondary" onPress={() => { setLoading(true); setError(''); setData(null); setReload(v => v + 1); }} /></>}
  </FormCard>;
}
