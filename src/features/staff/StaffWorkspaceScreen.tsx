import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, StyleSheet, View } from 'react-native';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { uuid } from 'expo';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { DateField } from '@/components/DateField';
import { pakistanCalendarISO } from '@/components/calendarDates';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { reportCategories } from '@/features/feedback/feedbackRepository';
import { pakistanDate, departureISO } from '@/features/rides/rideRepository';
import { workspace, WorkspaceError, type Appeal, type Campus, type CaseSummary, type Dashboard, type ReportCase, type StaffWrite, type SystemView } from './workspaceRepository';
type Mode = 'moderation' | 'campus' | 'system';
const roleNames = { university_admin: 'University reviewer', coordinator: 'Transport coordinator', system_admin: 'System administrator' };
const when = (value: string) => new Date(value).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function staffExpiryDate(value: string) {
  const date = departureISO(value, '23:59'), now = Date.now();
  return date && Date.parse(date) > now && Date.parse(date) <= now + 90 * 86400000 ? date : null;
}
export function StaffWorkspaceScreen({ mode }: { mode: Mode }) {
  const { client, account, ready } = useAuth();
  if (!ready) return <Screen title="Staff workspace"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!client || !account) return <Redirect href="/sign-in" />;
  return <Workspace key={account.id + mode} client={client} who={account.id} mode={mode} />;
}
function Workspace({ client, who, mode }: { client: NonNullable<ReturnType<typeof useAuth>['client']>; who: string; mode: Mode }) {
  const router = useRouter(), selection = useRef({ campus: '', report: '', appeal: '', tab: 'reports' as 'reports' | 'appeals' });
  const [campuses, setCampuses] = useState<Campus[]>([]), [campusId, setCampusId] = useState(''), [reportId, setReportId] = useState(''), [appealId, setAppealId] = useState(''), [tab, setTab] = useState<'reports' | 'appeals'>('reports');
  const [cases, setCases] = useState<CaseSummary[] | null>(null), [report, setReport] = useState<ReportCase | null>(null), [appeals, setAppeals] = useState<Appeal[] | null>(null), [dashboard, setDashboard] = useState<Dashboard | null>(null), [system, setSystem] = useState<SystemView | null>(null);
  const [busy, setBusy] = useState(false), [paused, setPaused] = useState(false), [notice, setNotice] = useState(''), [access, setAccess] = useState(false), [deadline, setDeadline] = useState(0);
  const [decision, setDecision] = useState<'warn' | 'suspend' | 'dismiss'>('warn'), [accept, setAccept] = useState('accept'), [reason, setReason] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [editing, setEditing] = useState(false), [userId, setUserId] = useState(''), [staffRole, setStaffRole] = useState<'university_admin' | 'coordinator'>('coordinator'), [staffCampus, setStaffCampus] = useState(''), [activeChoice, setActiveChoice] = useState('active'), [expiry, setExpiry] = useState(() => pakistanDate(Date.now() + 30 * 86400000));
  const [pending, setPending] = useState<StaffWrite | null>(null), [showMessages, setShowMessages] = useState(false);
  const [assignmentMaxDate] = useState(() => pakistanCalendarISO(Date.now() + 89 * 86400000));
  const live = useRef(false), version = useRef(0), ticket = useRef(0), running = useRef(false), abort = useRef<AbortController | null>(null), operation = useRef<StaffWrite | null>(null);
  const clear = useCallback(() => { setCases(null); setReport(null); setAppeals(null); setDashboard(null); setSystem(null); setReason(''); setConfirmed(false); setDeadline(0); }, []);
  const run = useCallback(async (work: (signal: AbortSignal, current: () => boolean) => Promise<void>) => {
    if (!live.current || running.current) return;
    running.current = true; const currentTicket = ++ticket.current, generation = version.current, controller = new AbortController(); abort.current = controller; setBusy(true); setNotice(''); setAccess(false);
    const current = () => live.current && generation === version.current && currentTicket === ticket.current && !controller.signal.aborted;
    const timer = setTimeout(() => controller.abort(), 20000);
    try { await work(controller.signal, current); }
    catch (e) { if (live.current && generation === version.current) { clear(); setPaused(true); setNotice(e instanceof WorkspaceError ? e.message : 'Workspace is temporarily unavailable.'); setAccess(e instanceof WorkspaceError && e.access); } }
    finally { clearTimeout(timer); if (currentTicket === ticket.current) { running.current = false; if (live.current) setBusy(false); } }
  }, [clear]);
  const refresh = useCallback(() => run(async (signal, current) => {
    const selected = { ...selection.current }; clear();
    const role = mode === 'system' ? 'system_admin' : 'university_admin';
    const scopes = mode !== 'system' ? await Promise.all([workspace(client, who, 'campuses', { role: 'coordinator' }, signal), workspace(client, who, 'campuses', { role: 'university_admin' }, signal), workspace(client, who, 'campuses', { role: 'system_admin' }, signal)])
      : [await workspace(client, who, 'campuses', { role }, signal)];
    if (!current()) return;
    const available = [...new Map(scopes.flatMap(s => s.data).map(c => [c.id, c])).values()];
    const chosen = available.find(c => c.id === selected.campus)?.id ?? available[0]?.id ?? '';
    setCampuses(available); selection.current.campus = chosen; setCampusId(chosen);
    if (!chosen) throw new WorkspaceError('No active campus assignment is available.', false, true);
    let expiresAt = Math.min(...scopes.map(s => s.expiresAt));
    if (mode === 'campus') { const result = await workspace(client, who, 'dashboard', { campusId: chosen }, signal); if (current()) setDashboard(result.data); expiresAt = Math.min(expiresAt, result.expiresAt); }
    else if (mode === 'system') { const result = await workspace(client, who, 'system', {}, signal); if (current()) setSystem(result.data); expiresAt = Math.min(expiresAt, result.expiresAt); }
    else if (selected.report) { const result = await workspace(client, who, 'report', { reportId: selected.report }, signal); if (current()) setReport(result.data); expiresAt = Math.min(expiresAt, result.expiresAt); }
    else if (selected.tab === 'appeals') { const result = await workspace(client, who, 'appeals', { campusId: chosen }, signal); if (current()) setAppeals(result.data); expiresAt = Math.min(expiresAt, result.expiresAt); }
    else { const result = await workspace(client, who, 'reports', { campusId: chosen }, signal); if (current()) setCases(result.data); expiresAt = Math.min(expiresAt, result.expiresAt); }
    if (current()) { setDeadline(expiresAt); setPaused(false); }
  }), [client, who, mode, run, clear]);
  useFocusEffect(useCallback(() => {
    const show = () => { live.current = true; version.current++; void refresh(); };
    const hide = () => { live.current = false; version.current++; ticket.current++; abort.current?.abort(); running.current = false; clear(); setBusy(false); setPaused(true); };
    show(); const listener = AppState.addEventListener('change', next => next === 'active' ? show() : hide());
    const visibility = () => document.visibilityState === 'visible' ? show() : hide();
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => { hide(); listener.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility); };
  }, [refresh, clear]));
  useEffect(() => { if (!deadline) return; const timer = setTimeout(() => { clear(); setPaused(true); }, Math.max(0, deadline - Date.now())); return () => clearTimeout(timer); }, [deadline, clear]);
  const change = (values: Partial<typeof selection.current>) => { selection.current = { ...selection.current, ...values }; setCampusId(selection.current.campus); setReportId(selection.current.report); setAppealId(selection.current.appeal); setTab(selection.current.tab); void refresh(); };
  const write = (requested: StaffWrite) => { if (operation.current && operation.current.args.operationId !== requested.args.operationId) return;
    operation.current = requested; setPending(requested);
    void run(async (signal, current) => {
      try {
        if (requested.operation === 'reviewReport') await workspace(client, who, requested.operation, requested.args, signal);
        else if (requested.operation === 'reviewAppeal') await workspace(client, who, requested.operation, requested.args, signal);
        else await workspace(client, who, requested.operation, requested.args, signal);
        if (current()) { operation.current = null; setPending(null); setNotice('The action is recorded. Refresh to continue.'); setEditing(false); selection.current.report = ''; selection.current.appeal = ''; setReportId(''); setAppealId(''); clear(); setPaused(true); }
      } catch (e) { if (current() && e instanceof WorkspaceError && !e.uncertain) { operation.current = null; setPending(null); } throw e; }
    });
  };
  const reconcile = () => { const last = operation.current; if (!last) return; void run(async (signal, current) => {
    const result = await workspace(client, who, 'resolve', { operationId: last.args.operationId, kind: last.operation === 'assign' ? 'staff' : last.operation === 'reviewReport' ? 'report' : 'appeal' }, signal);
    if (!current()) return;
    if (result.data.found) { if (result.data.operationId !== last.args.operationId) throw new WorkspaceError(); operation.current = null; setPending(null); setNotice('The last action is recorded. Refresh to continue.'); setEditing(false); selection.current.report = ''; selection.current.appeal = ''; setReportId(''); setAppealId(''); clear(); setPaused(true); }
    else setNotice('No result is confirmed yet. You can retry the same action.');
  }); };
  const ready = !busy && !pending && !paused, appeal = appeals?.find(a => a.id === appealId);
  const canSubmit = ready && confirmed && reason.trim().length >= 10;
  const reasonField = <Field surface label="Decision reason" value={reason} maxLength={1000} multiline style={styles.reason} onChangeText={value => { setReason(value); setConfirmed(false); }} editable={!busy && !pending} />;
  const approval = <Checkbox label="I confirm the account, scope and decision" checked={confirmed} onChange={setConfirmed} disabled={!ready || reason.trim().length < 10} />;
  const back = () => { if (busy) return; if (reportId || appealId || editing) { setEditing(false); change({ report: '', appeal: '' }); } else router.dismissTo('/staff'); };
  return <Screen title={reportId ? 'Review report' : appealId ? 'Review appeal' : mode === 'campus' ? 'Campus overview' : mode === 'system' ? 'Staff & activity' : 'Reports & appeals'} testID="screen-staff-workflows" onBack={back}>
    {busy && <ActivityIndicator accessibilityLabel="Loading workspace" />}
    {!!notice && <AppText accessibilityRole="alert">{notice}</AppText>}
    {pending && <FormCard><AppText variant="label">Confirm the last action</AppText><Button label="Check last action" disabled={busy} onPress={reconcile} /><Button label="Retry same action" kind="secondary" disabled={busy} onPress={() => write(pending)} /></FormCard>}
    {access && <Button label="Confirm staff access" kind="secondary" onPress={() => router.push({ pathname: '/staff', params: { resume: 'workflow' } })} />}
    {paused && <FormCard><AppText variant="label">Private view paused</AppText><AppText tone="muted">Your place and decision choice are kept. Resume to check current access.</AppText><Button label="Resume workspace" disabled={busy} onPress={() => void refresh()} /></FormCard>}
    {!reportId && !appealId && campuses.length > 0 && <SelectionField label="Campus" value={campusId} options={campuses.map(c => ({ id: c.id, label: c.name + ' · ' + c.universityName }))} disabled={!ready} onChange={id => change({ campus: id, report: '', appeal: '' })} />}
    {mode === 'moderation' && !reportId && !appealId && !paused && <>
      <View style={styles.row}><View style={styles.fill}><Button label="Reports" kind={tab === 'reports' ? 'primary' : 'secondary'} disabled={!ready} onPress={() => change({ tab: 'reports', appeal: '' })} /></View><View style={styles.fill}><Button label="Appeals" kind={tab === 'appeals' ? 'primary' : 'secondary'} disabled={!ready} onPress={() => change({ tab: 'appeals', report: '' })} /></View></View>
      {cases?.length === 0 && <AppText tone="muted">No open reports.</AppText>}{cases?.map(c => <FormCard key={c.id}><AppText variant="label">{reportCategories[c.category]}</AppText><AppText tone="muted">{when(c.createdAt)}</AppText><Button label="Review report" disabled={!ready} onPress={() => change({ report: c.id })} /></FormCard>)}
      {appeals?.length === 0 && <AppText tone="muted">No open appeals.</AppText>}{appeals?.map(a => <FormCard key={a.id}><AppText variant="label">{a.action === 'suspend' ? 'Account restriction appeal' : 'Notice appeal'}</AppText><AppText tone="muted">{when(a.createdAt)}</AppText><Button label="Review appeal" disabled={!ready} onPress={() => change({ appeal: a.id, tab: 'appeals' })} /></FormCard>)}
    </>}
    {report && <><FormCard><AppText variant="heading">{reportCategories[report.category]}</AppText><AppText>{report.details}</AppText><AppText tone="muted">Reporter: {report.reporter}{'\n'}Counterpart: {report.counterpart}</AppText></FormCard>
      {report.messages.length > 0 && <><Button label={showMessages ? 'Hide booking messages' : 'Show booking messages'} kind="secondary" onPress={() => setShowMessages(v => !v)} />
        {showMessages && <FormCard><AppText variant="label">Booking messages</AppText>{report.messages.map((m, i) => <View key={i} style={styles.message}><AppText variant="label">{m.role} · {when(m.createdAt)}</AppText><AppText>{m.body}</AppText></View>)}</FormCard>}</>}
      {report.status === 'open' ? <FormCard><SelectionField label="Report decision" value={decision} options={[{ id: 'warn', label: 'Send a warning' }, { id: 'suspend', label: 'Restrict account access' }, { id: 'dismiss', label: 'Dismiss report' }]} disabled={!ready} onChange={value => { setDecision(value as typeof decision); setConfirmed(false); }} />
        {decision === 'suspend' && <AppText tone="muted">Restriction blocks rides, messages and calls. The account holder can appeal.</AppText>}{reasonField}{approval}
        <Button label="Record report decision" disabled={!canSubmit} onPress={() => write({ operation: 'reviewReport', args: { reportId, operationId: uuid.v4(), decision, reason: reason.replace(/[\r\n\t]+/g, ' ').trim() } })} /></FormCard>
        : <FormCard><AppText variant="label">Report {report.status}</AppText><AppText>{report.decision}</AppText></FormCard>}
    </>}
    {appeal && <><FormCard><AppText variant="label">Original decision</AppText><AppText>{appeal.reason}</AppText><AppText variant="label">Appeal statement</AppText><AppText>{appeal.details}</AppText></FormCard>
      <FormCard><SelectionField label="Appeal decision" value={accept} options={[{ id: 'accept', label: 'Accept appeal' }, { id: 'deny', label: 'Keep original decision' }]} disabled={!ready} onChange={value => { setAccept(value); setConfirmed(false); }} />{reasonField}{approval}
        <Button label="Record appeal decision" disabled={!canSubmit} onPress={() => write({ operation: 'reviewAppeal', args: { appealId, operationId: uuid.v4(), accept: accept === 'accept', reason: reason.replace(/[\r\n\t]+/g, ' ').trim() } })} /></FormCard></>}
    {dashboard && <><View style={styles.metrics}>{[['Active rides', dashboard.activeRides], ['Completed', dashboard.completedRides], ['Cancelled', dashboard.cancelledRides], ['Student requests', dashboard.studentQueue], ['Driver requests', dashboard.driverQueue]].map(([label, count]) => <View key={label} style={styles.metric}><FormCard><AppText variant="heading">{count}</AppText><AppText>{label}</AppText></FormCard></View>)}</View>
      <AppText variant="heading">Travel requests</AppText><AppText tone="muted">Last 30 days. Only areas and time groups with at least five students are shown.</AppText>{dashboard.demand.length === 0 && <AppText>No groups have enough students yet.</AppText>}
      {dashboard.demand.map(d => <FormCard key={d.area + d.period}><AppText variant="label">{d.area}</AppText><AppText>{d.period} · {d.requests} requests</AppText></FormCard>)}</>}
    {system && <>
      {!editing && <Button label="Assign campus staff" disabled={!ready} onPress={() => { setEditing(true); setUserId(''); setStaffRole('coordinator'); setStaffCampus(campusId); setActiveChoice('active'); setConfirmed(false); setReason(''); }} />}
      {editing ? <FormCard><Field surface label="Staff account ID" value={userId} onChangeText={value => { setUserId(value.trim()); setConfirmed(false); }} autoCapitalize="none" maxLength={36} editable={!busy && !pending} />
        <AppText tone="muted">Use a separate, confirmed staff account.</AppText><SelectionField label="Staff role" value={staffRole} options={[{ id: 'coordinator', label: roleNames.coordinator }, { id: 'university_admin', label: roleNames.university_admin }]} disabled={!ready} onChange={value => { setStaffRole(value as typeof staffRole); setConfirmed(false); }} />
        <SelectionField label="Assigned campus" value={staffCampus} options={campuses.map(c => ({ id: c.id, label: c.name }))} disabled={!ready} onChange={value => { setStaffCampus(value); setConfirmed(false); }} />
        <SelectionField label="Access" value={activeChoice} options={[{ id: 'active', label: 'Enable access' }, { id: 'inactive', label: 'Remove access' }]} disabled={!ready} onChange={value => { setActiveChoice(value); setConfirmed(false); }} />
        <DateField label="Expiry (DD/MM/YYYY)" value={expiry} onChange={value => { setExpiry(value); setConfirmed(false); }} min={pakistanCalendarISO()} max={assignmentMaxDate} disabled={busy || !!pending} />
        <AppText tone="muted">Choose an expiry within 90 days.</AppText>{reasonField}{approval}
        <Button label="Apply staff assignment" disabled={!canSubmit || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(userId) || !staffCampus || !staffExpiryDate(expiry)} onPress={() => write({ operation: 'assign', args: { operationId: uuid.v4(), userId, role: staffRole, campusId: staffCampus, active: activeChoice === 'active', expiresAt: staffExpiryDate(expiry)!, reason: reason.replace(/[\r\n\t]+/g, ' ').trim() } })} />
        <Button label="Cancel assignment edit" kind="secondary" disabled={busy} onPress={() => setEditing(false)} />
      </FormCard> : system.assignments.map(a => <FormCard key={a.id}><AppText variant="label">{roleNames[a.role]}</AppText><AppText selectable>{a.userId}</AppText><AppText tone="muted">{campuses.find(c => c.id === a.campusId)?.name ?? 'System scope'} · {a.active ? 'Active' : 'Inactive'}</AppText>{a.expiresAt && <AppText tone="muted">Until {when(a.expiresAt)}</AppText>}
        {a.role !== 'system_admin' && a.campusId && <Button label="Edit campus access" kind="secondary" disabled={!ready} onPress={() => { setEditing(true); setUserId(a.userId); setStaffRole(a.role as typeof staffRole); setStaffCampus(a.campusId!); setActiveChoice(a.active ? 'active' : 'inactive'); setReason(''); setConfirmed(false); }} />}</FormCard>)}
      {!editing && <><AppText variant="heading">Recent activity</AppText>{system.audit.map(a => <FormCard key={a.id}><AppText variant="label">{a.action.replaceAll('_', ' ').replaceAll('.', ' · ')}</AppText><AppText tone="muted">{when(a.createdAt)}</AppText>{a.reason && <AppText>{a.reason}</AppText>}{a.actorId && <AppText selectable>Staff: {a.actorId}</AppText>}{a.targetId && <AppText selectable>Record: {a.targetId}</AppText>}</FormCard>)}</>}
    </>}
    {!paused && !busy && <Button label="Refresh workspace" kind="secondary" onPress={() => void refresh()} />}
  </Screen>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 12 }, fill: { flex: 1 }, reason: { minHeight: 112, textAlignVertical: 'top', paddingVertical: 12 }, message: { gap: 8 }, metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 }, metric: { minWidth: 136, flexGrow: 1, flexBasis: '44%' } });
