import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import House from 'lucide-react-native/icons/house';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import UserRound from 'lucide-react-native/icons/user-round';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Car from 'lucide-react-native/icons/car';
import Route from 'lucide-react-native/icons/route';
import KeyRound from 'lucide-react-native/icons/key-round';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Bell from 'lucide-react-native/icons/bell';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { getStaffAssignments } from '@/features/staff/staffAccessRepository';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';
import { studentAccess, type StudentSummary } from './portalStatus';
import { warmMapRuntime } from '@/features/rides/mapRuntime';
import { useApprovalClock } from './useApprovalClock';

type Tab = 'Home' | 'Requests' | 'Account';
const tabs = [{ label: 'Home', route: '/home', icon: House }, { label: 'Requests', route: '/requests', icon: ClipboardList }, { label: 'Account', route: '/account', icon: UserRound }] as const;

export function PortalScreen({ tab }: { tab: Tab }) {
  const { account, ready } = useAuth();
  if (!ready) return <Screen title="SathChalo"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!account) return <Redirect href="/sign-in" />;
  return <PortalContent key={account.id} tab={tab} />;
}

function ActionRow({ title, detail, icon: Icon, onPress, disabled = false }: { title: string; detail?: string; icon: LucideIcon; onPress?: () => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole={onPress || disabled ? 'button' : undefined} accessibilityLabel={onPress || disabled ? title : undefined} accessibilityState={{ disabled }} disabled={disabled || !onPress} onPress={onPress}
    style={({ pressed }) => [styles.row, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line }, pressed && styles.pressed]}>
    <View style={[styles.icon, { backgroundColor: colors.tint }]}><Icon size={22} color={colors.brandDark} strokeWidth={1.8} aria-hidden /></View>
    <View style={styles.copy}><AppText variant="label">{title}</AppText>{detail && <AppText tone="brandDark" style={styles.description}>{detail}</AppText>}</View>
    {onPress && <ChevronRight size={20} color={colors.muted} aria-hidden />}
  </Pressable>;
}

function PortalContent({ tab }: { tab: Tab }) {
  const router = useRouter();
  const { account, client, signOut } = useAuth();
  const { colors } = useTheme();
  const [snapshot, setSnapshot] = useState<{ profile: StudentSummary | null; staff: boolean; failed: boolean } | null>(null);
  const [revision, setRevision] = useState(0), [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const accountId = account!.id;
  useEffect(() => { if (tab !== 'Home') return; const timer = setTimeout(() => { void warmMapRuntime(); }, 750); return () => clearTimeout(timer); }, [tab]);
  useFocusEffect(useCallback(() => {
    let active = true, generation = revision;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = async () => {
      const request = ++generation;
      clearTimeout(timer);
      setSnapshot(null);
      if (!client) { if (active) setSnapshot({ profile: null, staff: false, failed: true }); return; }
      timer = setTimeout(() => {
        if (active && request === generation) {
          generation += 1;
          setSnapshot({ profile: null, staff: false, failed: true });
        }
      }, 10000);
      const [profile, staff] = await Promise.allSettled([
        client.from('profiles').select('full_name,verification_status,verification_valid_until').eq('id', accountId).maybeSingle(),
        getStaffAssignments(client, accountId),
      ]);
      if (!active || request !== generation) return;
      clearTimeout(timer);
      const validProfile = profile.status === 'fulfilled' && !profile.value.error;
      setSnapshot({ profile: validProfile ? profile.value.data as StudentSummary | null : null, staff: staff.status === 'fulfilled' && staff.value.length > 0,
        failed: !validProfile || staff.status === 'rejected' });
    };
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') void refresh(); });
    return () => { active = false; generation += 1; clearTimeout(timer); subscription.remove(); setSnapshot(null); };
  }, [client, accountId, revision]));
  const now = useApprovalClock(snapshot?.profile?.verification_valid_until);
  const access = studentAccess(snapshot?.profile ?? null, now);
  const openStudent = () => router.push(snapshot?.profile && !['draft', 'rejected'].includes(snapshot.profile.verification_status) ? '/verification/complete' : '/verification/profile');
  const studentRow = snapshot && !snapshot.failed && !(snapshot.staff && !snapshot.profile)
    ? <ActionRow title={tab === 'Home' ? access.label : access.action} detail={access.detail} icon={ShieldCheck} onPress={openStudent} /> : null;
  const staffRow = snapshot?.staff ? <ActionRow title="Staff workspace" detail="Review applications for your university." icon={ShieldCheck} onPress={() => router.push('/staff')} /> : null;
  async function leave() {
    if (busy) return;
    setBusy(true); setNotice('');
    const result = await signOut();
    if (result.ok) router.replace('/sign-in');
    else { setNotice(result.message); setBusy(false); }
  }

  return <Screen title={tab === 'Home' ? 'SathChalo' : tab} headerAction={tab === 'Home' ? <IconButton icon={Bell} label="Notifications" onPress={() => router.push('/notifications')} /> : undefined} testID={`screen-portal-${tab.toLowerCase()}`} bottomNavigation={
    <View style={[styles.navigation, { backgroundColor: colors.surface, borderTopColor: colors.line }]}>
      {tabs.map(({ label, route, icon: Icon }) => <Pressable key={label} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: tab === label }} onPress={() => { if (tab !== label) router.replace(route); }}
        style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
        <View style={[styles.tabIcon, { backgroundColor: tab === label ? colors.tint : 'transparent' }]}><Icon size={20} strokeWidth={tab === label ? 2 : 1.8} color={tab === label ? colors.brandDark : colors.muted} aria-hidden /></View>
        <AppText variant="label" style={styles.tabLabel} tone={tab === label ? 'brandDark' : 'muted'}>{label}</AppText>
      </Pressable>)}
    </View>
  }>
    {tab === 'Home' && <>
      <View style={[styles.hero, { backgroundColor: colors.tint }]}>
        <AppText variant="title">Your campus.{ '\n' }Better together.</AppText>

      </View>
      {snapshot && !snapshot.failed && access.approved
        ? <View style={styles.approved}><ShieldCheck size={22} color={colors.brandDark} aria-hidden /><AppText variant="label" tone="brandDark">Student approved</AppText></View>
        : studentRow}
      {staffRow}
      <View style={[styles.commute, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <AppText variant="heading">Plan your next commute</AppText>

        <View style={styles.actions}><View style={styles.action}><Button label="Find a ride" onPress={() => router.push('/rides')} /></View><View style={styles.action}><Button label="Offer a ride" onPress={() => router.push('/rides/offer')} /></View></View>
        <Button label="My trips" kind="secondary" onPress={() => router.push('/rides/trips')} />
      </View>
      <ActionRow title="Messages" icon={MessageCircle} onPress={() => router.push('/inbox')} />
      <ActionRow title="How it works" icon={Route} onPress={() => setExpanded((value) => !value)} />
      <Modal visible={expanded} transparent animationType="fade" onRequestClose={() => setExpanded(false)}><View style={styles.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Close guide" style={StyleSheet.absoluteFill} onPress={() => setExpanded(false)} /><View accessibilityViewIsModal style={[styles.guide, { backgroundColor: colors.surface, borderColor: colors.line }]}><AppText variant="heading">How it works</AppText><View style={styles.steps}><AppText>1. Apply for student access from Requests.</AppText><AppText>2. Your university reviews your documents.</AppText><AppText>3. Find a seat or apply to drive and share your commute.</AppText></View><Button label="Done" onPress={() => setExpanded(false)} /></View></View></Modal>
    </>}
    {tab === 'Requests' && <>

      {studentRow}
      <ActionRow title="Become a driver" detail="Apply or view your driver status." icon={Car} onPress={() => router.push('/driver')} />
      <ActionRow title="Contact university team" detail="Reviewer, coordinator and verification help" icon={KeyRound} onPress={() => router.push('/account-support')} />
      {staffRow}
    </>}
    {tab === 'Account' && <>
      <View style={[styles.hero, { backgroundColor: colors.tint }]}><UserRound size={32} color={colors.brandDark} aria-hidden /><AppText variant="heading">{snapshot?.profile?.full_name || 'Your account'}</AppText><AppText style={styles.email}>{account?.email}</AppText></View>
      <ActionRow title="My profile" detail="Your university details" icon={UserRound} onPress={() => router.push('/verification/profile')} />
      <ActionRow title="My ride profile" detail="Ratings, vehicles and trip activity" icon={UserRound} onPress={() => router.push('/trip-profile')} />
      <ActionRow title="Approval requests" icon={ClipboardList} onPress={() => router.replace('/requests')} />
      <ActionRow title="Account notices" icon={Bell} onPress={() => router.push('/account-notices')} />
      <ActionRow title="Account support" icon={KeyRound} onPress={() => router.push('/account-support')} />
      {staffRow}
      <Button label={busy ? 'Signing out…' : 'Sign out'} kind="ghost" onPress={() => void leave()} disabled={busy} />
      {!!notice && <AppText accessibilityRole="alert">{notice}</AppText>}
    </>}
    {!snapshot && <ActivityIndicator accessibilityLabel="Loading your updates" color={colors.brand} />}
    {snapshot?.failed && <View style={styles.steps}><AppText tone="muted">Your updates couldn’t be loaded. You can still use your home page.</AppText><Button label="Retry updates" kind="secondary" onPress={() => setRevision((value) => value + 1)} /></View>}
  </Screen>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#00000099' },
  guide: { padding: 20, gap: 20, borderRadius: 20, borderWidth: 1, width: '100%', maxWidth: 440, alignSelf: 'center' },
  hero: { padding: 14, borderRadius: 16, gap: 8 },
  intro: { gap: 8 },
  row: { minHeight: 60, padding: 10, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  description: { fontSize: 13, lineHeight: 19 },
  tabIcon: { width: 48, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  commute: { padding: 14, gap: 10, borderRadius: 16, borderWidth: 1 },
  actions: { flexDirection: 'row', gap: 12 }, action: { flex: 1 },
  approved: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  steps: { gap: 12, paddingHorizontal: 4 },
  navigation: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 6, gap: 8, borderTopWidth: 1 },
  tabLabel: { fontSize: 13, lineHeight: 19 },
  tab: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 4 },
  pressed: { opacity: 0.75 }, email: { flexShrink: 1 },
});
