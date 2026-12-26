import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, StyleSheet, View } from 'react-native';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { uuid } from 'expo';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { DateField } from '@/components/DateField';
import { pakistanCalendarISO } from '@/components/calendarDates';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { departureISO, pakistanDate } from '@/features/rides/rideRepository';
import { MemberInsights } from '@/features/profiles/MemberInsights';
import { getStaffAssignments } from './staffAccessRepository';
import { workspace, WorkspaceError, type Coverage, type MemberProfile, type MemberSummary, type MemberAction, type StaffOperationWrite, type TeamMember } from './workspaceRepository';

type Mode = 'overview' | 'members' | 'team';
const roles = { university_admin: 'University reviewer', coordinator: 'Campus coordinator', system_admin: 'System administrator' };
const actions: Record<MemberAction, string> = { suspend: 'Restrict student access', restore: 'Lift account restriction', revoke_driver: 'Revoke driver access', allow_driver_reapply: 'Allow driver reapplication' };
const when = (v: string) => new Date(v).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });
export function StaffOperationsScreen({ mode }: { mode: Mode }) {
  const { client, account, ready } = useAuth();
  if (!ready) return <Screen title="University operations"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!client || !account) return <Redirect href="/sign-in" />;
  return <Operations key={account.id + mode} client={client} who={account.id} mode={mode} />;
}
function Operations({ client, who, mode }: { client: NonNullable<ReturnType<typeof useAuth>['client']>; who: string; mode: Mode }) {
  const router = useRouter(), { campus } = useLocalSearchParams<{ campus?: string }>();
  const [coverage, setCoverage] = useState<Coverage[]>([]), [campusId, setCampusId] = useState(''), [universityId, setUniversityId] = useState('');
  const [members, setMembers] = useState<MemberSummary[]>([]), [next, setNext] = useState<string | null>(null), [profile, setProfile] = useState<MemberProfile | null>(null), [team, setTeam] = useState<TeamMember[]>([]);
  const [busy, setBusy] = useState(false), [paused, setPaused] = useState(false), [notice, setNotice] = useState(''), [denied, setDenied] = useState(false), [admin, setAdmin] = useState(false), [deadline, setDeadline] = useState(0);
  const [search, setSearch] = useState(''), [editing, setEditing] = useState(false), [memberEdit, setMemberEdit] = useState(false), [userId, setUserId] = useState(''), [role, setRole] = useState<'university_admin' | 'coordinator'>('university_admin'), [access, setAccess] = useState('active');
  const [expiry, setExpiry] = useState(() => pakistanDate(Date.now() + 14 * 86400000)), [reason, setReason] = useState(''), [confirmed, setConfirmed] = useState(false), [action, setAction] = useState<MemberAction>('suspend'), [uncertain, setUncertain] = useState(false);
  const selected = useRef({ campus: campus ?? '', university: '', member: '', query: '', after: null as string | null });
  const active = useRef(false), generation = useRef(0), controller = useRef<AbortController | null>(null), running = useRef(false), pending = useRef<StaffOperationWrite | null>(null);
  const clear = useCallback(() => { setMembers([]); setProfile(null); setTeam([]); setReason(''); setConfirmed(false); setDeadline(0); }, []);
  const load = useCallback(async () => {
    if (!active.current || running.current || pending.current) return;
    running.current = true; const ticket = ++generation.current, abort = new AbortController(); controller.current = abort; setBusy(true); setDenied(false); clear();
    const current = () => active.current && generation.current === ticket && !abort.signal.aborted;
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      const [r, assignments] = await Promise.all([workspace(client, who, 'coverage', {}, abort.signal), getStaffAssignments(client, who)]);
      if (!current()) return;
      setAdmin(assignments.some(a => a.role === 'system_admin')); setCoverage(r.data);
      const c = r.data.find(c => c.id === selected.current.campus) ?? r.data.find(c => c.universityId === selected.current.university) ?? r.data[0];
      if (!c) throw new WorkspaceError('No active staff assignment is available.', false, true);
      selected.current.campus = c.id; selected.current.university = c.universityId; setCampusId(c.id); setUniversityId(c.universityId);
      let end = r.expiresAt;
      if (mode === 'members') {
        if (selected.current.member) { const p = await workspace(client, who, 'member', { userId: selected.current.member }, abort.signal); if (p.data.campusId !== c.id) throw new WorkspaceError(); if (current()) setProfile(p.data); end = Math.min(end, p.expiresAt); }
        else { const p = await workspace(client, who, 'members', { campusId: c.id, query: selected.current.query, after: selected.current.after }, abort.signal); if (current()) { setMembers(p.data.items); setNext(p.data.next); } end = Math.min(end, p.expiresAt); }
      } else if (mode === 'team') { const t = await workspace(client, who, 'directory', { campusId: c.id }, abort.signal); if (current()) setTeam(t.data); end = Math.min(end, t.expiresAt); }
      if (current()) { setDeadline(end); setPaused(false); }
    } catch (e) { if (active.current && generation.current === ticket) { clear(); setCoverage([]); setPaused(true); setDenied(e instanceof WorkspaceError && e.access); setNotice(e instanceof Error ? e.message : 'Operations could not be loaded.'); } }
    finally { clearTimeout(timer); if (generation.current === ticket) { running.current = false; if (active.current) setBusy(false); } }
  }, [client, who, mode, clear]);
  useFocusEffect(useCallback(() => {
    const hide = () => { generation.current++; controller.current?.abort(); running.current = false; clear(); setCoverage([]); setAdmin(false); setPaused(true); setBusy(false); if (pending.current) setUncertain(true); };
    const show = () => { active.current = true; if (!pending.current) void load(); };
    active.current = true; show();
    const app = AppState.addEventListener('change', s => { if (s === 'active') show(); else hide(); });
    const visibility = () => { if (document.visibilityState === 'visible') show(); else hide(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => { active.current = false; hide(); app.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility); };
  }, [load, clear]));
  useEffect(() => { if (!deadline) return; const timer = setTimeout(() => { clear(); setCoverage([]); setPaused(true); setAdmin(false); }, Math.max(0, deadline - Date.now())); return () => clearTimeout(timer); }, [deadline, clear]);
  const change = (part: Partial<typeof selected.current>) => { if (running.current || pending.current) return; selected.current = { ...selected.current, ...part }; setEditing(false); setMemberEdit(false); setNotice(''); void load(); };
  async function write(write: StaffOperationWrite) {
    if (running.current || (pending.current && pending.current.args.operationId !== write.args.operationId)) return;
    pending.current = write; running.current = true; const ticket = ++generation.current, abort = new AbortController(); controller.current = abort; setBusy(true); setNotice('');
    const timer = setTimeout(() => abort.abort(), 20000); let success = false;
    try {
      if (write.operation === 'assign') await workspace(client, who, 'assign', write.args, abort.signal); else await workspace(client, who, 'control', write.args, abort.signal);
      if (active.current && generation.current === ticket) { pending.current = null; setUncertain(false); setEditing(false); setMemberEdit(false); setNotice('Change recorded.'); success = true; }
    } catch (e) { if (active.current && generation.current === ticket) { const unsure = !(e instanceof WorkspaceError) || e.uncertain; setUncertain(unsure); if (!unsure) pending.current = null; clear(); setPaused(true); setDenied(e instanceof WorkspaceError && e.access); setNotice(e instanceof Error ? e.message : 'Check the last action before continuing.'); } }
    finally { clearTimeout(timer); if (generation.current === ticket) { running.current = false; if (active.current) setBusy(false); if (success) void load(); } }
  }
  async function resolve() {
    const last = pending.current; if (!last || running.current) return;
    running.current = true; const ticket = ++generation.current, abort = new AbortController(); controller.current = abort; setBusy(true); const timer = setTimeout(() => abort.abort(), 20000); let found = false;
    try {
      const r = last.operation === 'control' ? await workspace(client, who, 'resolveMember', { operationId: last.args.operationId }, abort.signal) : await workspace(client, who, 'resolve', { operationId: last.args.operationId, kind: 'staff' }, abort.signal);
      if (active.current && generation.current === ticket) { found = r.data.found; if (found) { pending.current = null; setUncertain(false); setEditing(false); setMemberEdit(false); setNotice('The last change is recorded.'); } else setNotice('No change is confirmed. Retry the same action or check again.'); }
    } catch { if (active.current && generation.current === ticket) setNotice('The last action could not be checked. Confirm access and retry.'); }
    finally { clearTimeout(timer); if (generation.current === ticket) { running.current = false; if (active.current) setBusy(false); if (found) void load(); } }
  }
  const c = coverage.find(c => c.id === campusId), universities = [...new Map(coverage.map(c => [c.universityId, { id: c.universityId, label: c.universityName }])).values()];
  const escalations = universities.map(u => ({ ...u, campuses: coverage.filter(c => c.universityId === u.id && c.adminQueue + c.coordinatorQueue > 0) })).filter(u => u.campuses.length);
  const ready = !busy && !paused && !pending.current, reasonValid = reason.trim().length >= 10 && reason.length <= 1000;
  const back = () => { if (busy || pending.current) return; if (editing || memberEdit) { setEditing(false); setMemberEdit(false); setReason(''); setConfirmed(false); } else if (selected.current.member) change({ member: '' }); else router.dismissTo('/staff'); };
  const profileActions = (Object.keys(actions) as MemberAction[]).filter(a => !profile ? false : a === 'restore' ? profile.status === 'suspended' && profile.canRestore : a === 'suspend' ? !['suspended', 'deactivated'].includes(profile.status) : a === 'revoke_driver' ? !!profile.driving && profile.driving !== 'revoked' : ['revoked', 'suspended'].includes(profile.driving ?? ''));
  const requestAction = () => { if (!profileActions.length) return; setAction(profileActions[0]!); setReason(''); setConfirmed(false); setMemberEdit(true); };
  const editStaff = (person?: TeamMember) => { setUserId(person?.userId ?? ''); setRole(person?.role ?? 'university_admin'); setAccess(person?.active === false ? 'inactive' : 'active'); setExpiry(pakistanDate(Date.now() + 14 * 86400000)); setReason(''); setConfirmed(false); setEditing(true); };
  const reasonFields = <><Field surface label="Reason for change" value={reason} onChangeText={v => { setReason(v); setConfirmed(false); }} multiline maxLength={1000} editable={ready} /><Checkbox label="I confirm this person, campus and action" checked={confirmed} onChange={setConfirmed} disabled={!ready || !reasonValid} /></>;
  const title = editing ? 'Campus staff access' : memberEdit ? 'Member access' : profile ? 'Member profile' : mode === 'overview' ? 'University operations' : mode === 'team' ? 'Campus team' : 'Member directory';
  return <Screen title={title} testID="screen-staff-operations" onBack={back}>
    {busy && <ActivityIndicator accessibilityLabel="Loading operations" />}
    {!!notice && <AppText accessibilityRole="alert" tone="brandDark">{notice}</AppText>}
    {denied && <Button label="Confirm staff access" onPress={() => router.push({ pathname: '/staff', params: { resume: 'workflow' } })} />}
    {uncertain && <FormCard><AppText variant="label">Check the last change</AppText><Button label="Check action status" disabled={busy} onPress={() => void resolve()} /><Button label="Retry same change" kind="secondary" disabled={busy} onPress={() => { if (pending.current) void write(pending.current); }} /></FormCard>}
    {paused && !uncertain && <FormCard><AppText variant="label">Private view paused</AppText><Button label="Resume operations" disabled={busy} onPress={() => void load()} /></FormCard>}
    {!paused && !profile && !editing && <>
      <SelectionField label="University" value={universityId} disabled={!ready} options={universities} onChange={id => change({ university: id, campus: '', member: '', after: null })} />
      <SelectionField label="Campus" value={campusId} disabled={!ready} options={coverage.filter(c => c.universityId === universityId).map(c => ({ id: c.id, label: c.name }))} onChange={id => change({ campus: id, member: '', after: null })} />
    </>}
    {c && <AppText variant="caption" tone="brandDark">{c.universityName} · {c.name}</AppText>}
    {mode === 'overview' && c && !paused && <>
      {admin && escalations.length > 0 && <FormCard><AppText variant="heading">Universities needing review coverage</AppText>{escalations.map(u => <View key={u.id} style={{ gap: 8 }}><AppText variant="label">{u.label}</AppText><AppText tone="amber">{u.campuses.reduce((n, c) => n + c.adminQueue + c.coordinatorQueue, 0)} requests need fallback review</AppText><Button label={'Open ' + u.label} kind="secondary" onPress={() => change({ university: u.id, campus: u.campuses[0]!.id })} /></View>)}</FormCard>}
      <View style={styles.metrics}>{[['Student requests', c.students], ['Driver requests', c.drivers], ['Reviewers', c.reviewers], ['Coordinators', c.coordinators]].map(([label, value]) => <View key={label} style={styles.metric}><FormCard><AppText variant="heading">{value}</AppText><AppText>{label}</AppText></FormCard></View>)}</View>
      {(!c.reviewers || !c.coordinators || c.coordinatorQueue > 0 || c.adminQueue > 0) && <FormCard><AppText variant="heading">Coverage needs attention</AppText>{!c.reviewers && <AppText tone="amber">No active campus reviewer</AppText>}{!c.coordinators && <AppText tone="amber">No active campus coordinator</AppText>}{c.coordinatorQueue > 0 && <AppText>{c.coordinatorQueue} requests routed to the coordinator</AppText>}{c.adminQueue > 0 && <AppText>{c.adminQueue} requests routed to the system administrator</AppText>}</FormCard>}
      {c.canReview && <FormCard><AppText variant="heading">Review requests</AppText><Button label="Review student applications" onPress={() => router.push('/staff/review')} /><Button label="Review driver applications" kind="secondary" onPress={() => router.push('/staff/driver-review')} /></FormCard>}
      <Button label="Open member directory" kind="secondary" onPress={() => router.push({ pathname: '/staff/members', params: { campus: c.id } })} />
      {c.canManageStaff && <Button label="Manage campus team" kind="secondary" onPress={() => router.push({ pathname: '/staff/team', params: { campus: c.id } })} />}
      <AppText variant="heading">University coverage</AppText>{coverage.filter(x => x.universityId === universityId).map(x => <FormCard key={x.id}><AppText variant="label">{x.name}</AppText><AppText tone="muted">{x.reviewers} reviewers · {x.coordinators} coordinators</AppText>{x.adminQueue > 0 && <AppText tone="amber">{x.adminQueue} administrator requests</AppText>}{x.coordinatorQueue > 0 && <AppText tone="amber">{x.coordinatorQueue} coordinator requests</AppText>}{x.id !== c.id && <Button label={'Open ' + x.name} kind="ghost" onPress={() => change({ campus: x.id })} />}</FormCard>)}
    </>}
    {mode === 'members' && !profile && !paused && <>
      <Field surface label="Name or student number" value={search} maxLength={80} onChangeText={setSearch} editable={ready} returnKeyType="search" onSubmitEditing={() => change({ query: search.trim(), after: null })} />
      <Button label="Search members" disabled={!ready} onPress={() => change({ query: search.trim(), after: null })} />
      {!busy && !members.length && <AppText tone="muted">No members found in this campus.</AppText>}
      {members.map(p => <FormCard key={p.id}><AppText variant="heading">{p.name}</AppText><AppText tone="muted">{p.studentNo} · {p.driving ? 'Student & driver' : 'Student'}</AppText><AppText tone={p.status === 'verified' ? 'brandDark' : 'muted'}>{p.status === 'verified' ? 'Student verified' : p.status.replaceAll('_', ' ')}</AppText><Button label={'Open profile for ' + p.name} kind="secondary" disabled={!ready} onPress={() => change({ member: p.id })} /></FormCard>)}
      {next && <Button label="Next page" kind="secondary" disabled={!ready} onPress={() => change({ after: next })} />}
      {selected.current.after && <Button label="First page" kind="ghost" disabled={!ready} onPress={() => change({ after: null })} />}
    </>}
    {profile && !memberEdit && <>
      <FormCard><AppText variant="title">{profile.name}</AppText><AppText tone="brandDark">{profile.studentNo}</AppText><AppText>Student · {profile.status}</AppText>{profile.validUntil && <AppText tone="muted">Verification until {when(profile.validUntil)}</AppText>}{profile.driving && <AppText>Driver · {profile.driving}</AppText>}</FormCard>
      <MemberInsights profile={profile} />
      {profile.canControl && profileActions.length > 0 && <Button label="Manage member access" kind="secondary" disabled={!ready} onPress={() => requestAction()} />}
    </>}
    {profile && memberEdit && <FormCard><AppText variant="heading">{profile.name}</AppText><SelectionField label="Access action" value={action} disabled={!ready} options={profileActions.map(id => ({ id, label: actions[id] }))} onChange={v => { setAction(v as MemberAction); setConfirmed(false); }} /><AppText tone="muted">Access changes take effect immediately. Trip history is retained.</AppText>{reasonFields}<Button label="Record access change" disabled={!ready || !confirmed || !reasonValid} onPress={() => void write({ operation: 'control', args: { userId: profile.id, action, operationId: uuid.v4(), reason: reason.replace(/[\r\n\t]+/g, ' ').trim() } })} /></FormCard>}
    {mode === 'team' && c && !paused && <>
      {editing ? <FormCard><AppText variant="heading">Staff assignment</AppText><Field surface label="Confirmed staff account ID" value={userId} onChangeText={v => { setUserId(v.trim()); setConfirmed(false); }} maxLength={36} autoCapitalize="none" editable={ready} /><AppText variant="caption" tone="muted">Use a separate confirmed staff account.</AppText><SelectionField label="Staff role" value={role} disabled={!ready} options={admin ? [{ id: 'university_admin', label: roles.university_admin }, { id: 'coordinator', label: roles.coordinator }] : [{ id: 'university_admin', label: roles.university_admin }]} onChange={v => { setRole(v as typeof role); setConfirmed(false); }} /><SelectionField label="Access" value={access} disabled={!ready} options={[{ id: 'active', label: 'Enable access' }, { id: 'inactive', label: 'Remove access' }]} onChange={v => { setAccess(v); setConfirmed(false); }} /><DateField label="Staff expiry (DD/MM/YYYY)" value={expiry} onChange={v => { setExpiry(v); setConfirmed(false); }} min={pakistanCalendarISO()} max={pakistanCalendarISO(Date.now() + 89 * 86400000)} disabled={!ready} />{reasonFields}<Button label="Save staff access" disabled={!ready || !confirmed || !reasonValid || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(userId) || !departureISO(expiry, '23:59') || Date.parse(departureISO(expiry, '23:59')!) <= Date.now() || Date.parse(departureISO(expiry, '23:59')!) > Date.now() + 90 * 86400000} onPress={() => void write({ operation: 'assign', args: { operationId: uuid.v4(), userId, campusId: c.id, role, active: access === 'active', expiresAt: departureISO(expiry, '23:59')!, reason: reason.replace(/[\r\n\t]+/g, ' ').trim() } })} /></FormCard>
        : <>{c.canManageStaff && <Button label={admin ? 'Assign campus staff' : 'Assign a reviewer'} disabled={!ready} onPress={() => editStaff()} />}{!team.length && <AppText tone="muted">No staff assigned to this campus.</AppText>}{team.map(p => <FormCard key={p.id}><AppText variant="heading">{p.name}</AppText><AppText tone="brandDark">{roles[p.role]}</AppText><AppText tone="muted">{p.active && (!p.expiresAt || Date.parse(p.expiresAt) > Date.now()) ? 'Active' : 'Inactive or expired'}{p.expiresAt ? ' · until ' + when(p.expiresAt) : ''}</AppText>{p.canEdit && <Button label={'Edit access for ' + p.name} kind="secondary" disabled={!ready} onPress={() => editStaff(p)} />}</FormCard>)}</>}
    </>}
    {!paused && !editing && !memberEdit && <Button label="Refresh operations" kind="ghost" disabled={!ready} onPress={() => void load()} />}
  </Screen>;
}
const styles = StyleSheet.create({ metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, metric: { flexGrow: 1, flexBasis: '44%', minWidth: 128 } });
