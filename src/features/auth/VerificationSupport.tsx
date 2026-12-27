import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import UserRound from 'lucide-react-native/icons/user-round';
import Mail from 'lucide-react-native/icons/mail';
import Phone from 'lucide-react-native/icons/phone';
import MapPin from 'lucide-react-native/icons/map-pin';
import Clock from 'lucide-react-native/icons/clock';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { DetailSheet } from '@/components/DetailSheet';
import { elevation } from '@/theme/elevation';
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
  const [selected, setSelected] = useState<Contact | null>(null);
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
  const actionName = (item: Contact, action: string) => action + (item.role === 'university_admin' ? ' reviewer' : item.role === 'coordinator' ? ' coordinator' : ' administrator');
  return <View style={styles.stack}>
    <View style={styles.heading}><View style={[styles.avatar, { backgroundColor: colors.tint }]}><GraduationCap size={24} color={colors.brandDark} aria-hidden /></View><View style={styles.fill}><AppText variant="heading">University support</AppText>{data?.campusName && <AppText variant="caption" tone="muted">{data.universityName}</AppText>}</View></View>
    {loading && <ActivityIndicator accessibilityLabel="Loading support contacts" color={colors.brand} />}
    {data && <>
      {!!data.campusName && <View style={[styles.campus, { backgroundColor: colors.tint }]}><AppText variant="label" tone="brandDark">{data.campusName}</AppText>{data.handledBy && <AppText variant="caption" tone="brandDark">Requests handled by: {roles[data.handledBy]}</AppText>}</View>}
      {!data.contacts.length && <FormCard><AppText tone="muted">{data.campusName ? 'Your university team has not published a support contact yet.' : 'University contacts appear after you save your student profile.'}</AppText></FormCard>}
      {data.contacts.map((item, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={'View ' + roles[item.role].toLowerCase() + ' contact'} onPress={() => setSelected(item)} style={({ pressed }) => [styles.contact, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed ? 0.8 : 1 }]}>
        <View style={[styles.avatar, { backgroundColor: colors.tint }]}><UserRound size={22} color={colors.brandDark} aria-hidden /></View><View style={styles.fill}><AppText variant="label">{item.name}</AppText><AppText variant="caption" tone="brandDark">{roles[item.role]}</AppText></View><ChevronRight size={20} color={colors.muted} aria-hidden />
      </Pressable>)}
      {data.notices.slice(0, 3).map((n, i) => <FormCard key={i}><AppText variant="label">{({ suspend: 'Account access restricted', restore: 'Account restriction lifted', revoke_driver: 'Driver access revoked', allow_driver_reapply: 'Driver reapplication available' } as Record<string, string>)[n.action]}</AppText><AppText>{n.reason}</AppText></FormCard>)}
    </>}
    <DetailSheet open={!!selected} title="University contact" close={() => setSelected(null)}>{selected && <>
      <View style={styles.heading}><View style={[styles.avatar, { backgroundColor: colors.tint }]}><UserRound size={24} color={colors.brandDark} aria-hidden /></View><View style={styles.fill}><AppText variant="heading">{selected.name}</AppText><AppText variant="caption" tone="brandDark">{roles[selected.role]}</AppText></View></View>
      {!!selected.email && <View style={styles.detail}><Mail size={20} color={colors.brandDark} aria-hidden /><AppText style={styles.fill} selectable>{selected.email}</AppText></View>}
      {!!selected.phone && <View style={styles.detail}><Phone size={20} color={colors.brandDark} aria-hidden /><AppText style={styles.fill} selectable>{selected.phone}</AppText></View>}
      {!!selected.location && <View style={styles.detail}><MapPin size={20} color={colors.muted} aria-hidden /><AppText style={styles.fill}>{selected.location}</AppText></View>}
      {!!selected.hours && <View style={styles.detail}><Clock size={20} color={colors.muted} aria-hidden /><AppText style={styles.fill} variant="caption" tone="muted">{selected.hours}</AppText></View>}
      {!!selected.email && <Button label={actionName(selected, 'Email')} onPress={() => void contact('mailto:' + encodeURIComponent(selected.email) + '?subject=SathChalo%20verification%20support')} />}
      {!!selected.phone && <Button label={actionName(selected, 'Call')} kind="secondary" onPress={() => void contact('tel:' + selected.phone.replace(/[^+0-9]/g, ''))} />}
    </>}</DetailSheet>
    {!!error && <><AppText accessibilityRole="alert" tone="red">{error}</AppText><Button label="Reload contacts" kind="secondary" onPress={() => { setLoading(true); setError(''); setData(null); setSelected(null); setReload(v => v + 1); }} /></>}
  </View>;
}
const styles = StyleSheet.create({ stack: { gap: 14 }, heading: { flexDirection: 'row', alignItems: 'center', gap: 12 }, fill: { flex: 1, minWidth: 0, gap: 4 }, avatar: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, campus: { gap: 4, padding: 12, borderRadius: 16 }, contact: { minHeight: 76, borderWidth: 1, borderRadius: 18, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, detail: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 } });
