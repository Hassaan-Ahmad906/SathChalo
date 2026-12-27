import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { DateField } from '@/components/DateField';
import { pakistanCalendarISO } from '@/components/calendarDates';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { evidenceLabels, type EvidenceKind, requiredEvidence } from '@/features/verification/evidenceTypes';
import { ReviewLinkCard } from '@/features/verification/ReviewLinkCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useApprovalClock } from '@/features/portal/useApprovalClock';
import { driverEvidenceKinds, driverEvidenceLabels, displayLicenceDate, type DriverEvidenceKind } from '@/features/driver/driverRepository';
import { driverRejectionReasons, driverReviewChecks, loadDriverReviewApplication, loadDriverReviewDocument, loadDriverReviewQueue, recordDriverReviewDecision,
  type DriverDecisionInput, type DriverRejectionReason, type DriverReviewApplication, type DriverReviewCheck } from './driverReviewRepository';
import { loadReviewApplication, loadReviewDocument, loadReviewQueue, recordReviewDecision, rejectionReasons, reviewChecks, reviewValidityDate, StaffReviewError,
  type DecisionInput, type RejectionReason, type ReviewApplication, type ReviewCheck, type ReviewSummary } from './staffReviewRepository';

type Stage = 'queue' | 'application' | 'document' | 'decision' | 'approve' | 'reject' | 'recorded' | 'expired';
const titles: Record<Stage, string> = { queue: 'Verification queue', application: 'Review application', document: 'Secure document review', decision: 'Student review decision',
  approve: 'Confirm student approval', reject: 'Request changes or reject', recorded: 'Decision recorded', expired: 'Private review paused' };
const driverTitles: Record<Stage, string> = { ...titles, queue: 'Driver verification queue', application: 'Review driver eligibility', decision: 'Driver review decision', approve: 'Confirm driver approval' };
const documentLabels = { ...evidenceLabels, ...driverEvidenceLabels };
export function StaffReviewScreen({ kind = 'student' }: { kind?: 'student' | 'driver' }) {
  const { ready, client, account } = useAuth();
  const router = useRouter();
  if (!ready) return <Screen title="Verification queue"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!client || !account) return <Screen title="Verification queue" footer={<Button label="Sign in" onPress={() => router.replace('/sign-in')} />}><InfoBanner title="Sign in to continue">Use your provisioned staff account and authenticator.</InfoBanner></Screen>;
  return <StaffReviewForm key={`${account.id}:${kind}`} client={client} accountId={account.id} kind={kind} />;
}
function StaffReviewForm({ client, accountId, kind }: { client: SupabaseClient; accountId: string; kind: 'student' | 'driver' }) {
  const driver = kind === 'driver';
  const router = useRouter(), { colors } = useTheme();
  const [stage, setStage] = useState<Stage>('queue'), [items, setItems] = useState<ReviewSummary[]>([]);
  const [application, setApplication] = useState<ReviewApplication | DriverReviewApplication | null>(null);
  const [preview, setPreview] = useState<{ uri: string; kind: EvidenceKind | DriverEvidenceKind } | null>(null), [enlarged, setEnlarged] = useState(false);
  const [revealed, setRevealed] = useState(false), [checked, setChecked] = useState<Partial<Record<ReviewCheck | DriverReviewCheck, boolean>>>({});
  const [validDate, setValidDate] = useState(''), [reason, setReason] = useState<RejectionReason | DriverRejectionReason | ''>('');
  const [vehicleTypes, setVehicleTypes] = useState<('car' | 'motorcycle')[]>([]), [capacity, setCapacity] = useState('');
  const [notice, setNotice] = useState(''), [working, setBusy] = useState(false), [loaded, setLoaded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [canResume, setCanResume] = useState(false);
  const busy = working || paused;
  const [result, setResult] = useState<'approved' | 'rejected' | null>(null);
  const active = useRef(false), generation = useRef(0), pending = useRef(false), decisionPending = useRef(false);
  const controller = useRef<AbortController | null>(null), expiry = useRef<ReturnType<typeof setTimeout> | null>(null), leaseEnd = useRef(0);
  // Keep only opaque request/version handles and non-sensitive reviewer choices.
  // Never retain application identity or image bytes beyond their display lease.
  const handle = useRef<{ requestId: string; reviewVersion?: string; documentKind?: EvidenceKind | DriverEvidenceKind } | null>(null);

  const clearPrivate = useCallback(() => {
    generation.current++; controller.current?.abort(); controller.current = null;
    if (expiry.current) clearTimeout(expiry.current); expiry.current = null; leaseEnd.current = 0;
    pending.current = false; setBusy(false); setItems([]); setLoaded(false); setApplication(null); setPreview(null); setRevealed(false);
    setEnlarged(false);
  }, []);
  const clearChoices = useCallback(() => {
    setChecked({}); setValidDate(''); setReason(''); setResult(null); setEnlarged(false); setVehicleTypes([]); setCapacity('');
  }, []);
  const erase = useCallback(() => {
    clearPrivate(); clearChoices(); handle.current = null; setCanResume(false); setPaused(false);
  }, [clearPrivate, clearChoices]);
  const pause = useCallback(() => {
    if (!active.current) return;
    const uncertain = decisionPending.current;
    if (uncertain) {
      erase(); decisionPending.current = false; setStage('expired');
      setNotice('A decision in progress may have completed. Refresh the queue before reviewing again.');
    } else {
      clearPrivate(); setPaused(handle.current !== null);
      if (handle.current) setNotice('');
    }
  }, [erase, clearPrivate]);
  const lease = useCallback((expiresAt: number) => {
    const end = leaseEnd.current ? Math.min(leaseEnd.current, expiresAt) : expiresAt;
    if (expiry.current) clearTimeout(expiry.current); leaseEnd.current = end;
    expiry.current = setTimeout(pause, Math.max(0, end - Date.now()));
  }, [pause]);
  const run = useCallback(async (work: (signal: AbortSignal, current: () => boolean) => Promise<void>) => {
    if (!active.current || pending.current) return;
    pending.current = true; setBusy(true); setNotice('');
    const revision = generation.current, abort = new AbortController(); controller.current = abort;
    const current = () => active.current && generation.current === revision && !abort.signal.aborted;
    const timeout = setTimeout(() => abort.abort(), 20000);
    try { await work(abort.signal, current); }
    catch (error) {
      if (active.current && revision === generation.current) {
        if (error instanceof StaffReviewError && (error.uncertain || error.clearPrivate)) { erase(); decisionPending.current = false; setStage('expired'); }
        setNotice(error instanceof StaffReviewError ? error.message : 'Private review is unavailable. Refresh access and try again.');
      }
    } finally {
      clearTimeout(timeout);
      if (revision === generation.current) { controller.current = null; pending.current = false; decisionPending.current = false; setBusy(false); }
    }
  }, [erase]);
  const refreshQueue = useCallback(() => {
    if (pending.current) return;
    erase(); setStage('queue');
    void run(async (signal, current) => {
      const data = await (driver ? loadDriverReviewQueue : loadReviewQueue)(client, accountId, signal);
      if (current()) { setItems(data.items); setLoaded(true); lease(data.expiresAt); }
    });
  }, [accountId, client, driver, erase, lease, run]);
  useFocusEffect(useCallback(() => {
    active.current = true; refreshQueue();
    const state = AppState.addEventListener('change', (value) => { if (value !== 'active') pause(); });
    const hidden = () => { if (document.visibilityState !== 'visible') pause(); };
    if (Platform.OS === 'web') { document.addEventListener('visibilitychange', hidden); window.addEventListener('pagehide', pause); }
    return () => {
      active.current = false; state.remove(); erase(); decisionPending.current = false;
      if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', pause); }
    };
  }, [erase, pause, refreshQueue]));
  const open = (requestId: string) => {
    if (pending.current) return;
    erase(); setStage('application');
    void run(async (signal, current) => {
      const data = await (driver ? loadDriverReviewApplication : loadReviewApplication)(client, accountId, requestId, signal);
      if (current()) { handle.current = { requestId: data.requestId, reviewVersion: data.reviewVersion }; setCanResume(true); setApplication(data); lease(data.expiresAt); }
    });
  };
  const openDocument = (kind: EvidenceKind | DriverEvidenceKind) => {
    if (!application) return;
    if (handle.current) handle.current.documentKind = kind;
    setPreview(null); setEnlarged(false); setStage('document');
    void run(async (signal, current) => {
      const data = await (driver ? loadDriverReviewDocument(client, accountId, application.requestId, kind as DriverEvidenceKind, signal)
        : loadReviewDocument(client, accountId, application.requestId, kind as EvidenceKind, signal));
      if (current()) { lease(data.expiresAt); setPreview({ uri: data.uri, kind }); }
    });
  };
  const resume = () => {
    const saved = handle.current;
    if (!saved || pending.current) return;
    void run(async (signal, current) => {
      const data = await (driver ? loadDriverReviewApplication : loadReviewApplication)(client, accountId, saved.requestId, signal);
      if (!current()) return;
      const unchanged = !!saved.reviewVersion && saved.reviewVersion === data.reviewVersion;
      let image: { uri: string; expiresAt: number } | null = null;
      if (unchanged && stage === 'document' && saved.documentKind && (data.documentKinds as string[]).includes(saved.documentKind)) {
        image = await (driver ? loadDriverReviewDocument(client, accountId, data.requestId, saved.documentKind as DriverEvidenceKind, signal)
          : loadReviewDocument(client, accountId, data.requestId, saved.documentKind as EvidenceKind, signal));
      }
      if (!current()) return;
      if (!unchanged) { clearChoices(); setStage('application'); setNotice('The application changed. Check the evidence again before deciding.'); }
      handle.current = { requestId: data.requestId, reviewVersion: data.reviewVersion, ...(unchanged && saved.documentKind ? { documentKind: saved.documentKind } : {}) };
      setApplication(data); setPaused(false);
      if (image && saved.documentKind) setPreview({ uri: image.uri, kind: saved.documentKind });
      lease(image ? Math.min(data.expiresAt, image.expiresAt) : data.expiresAt);
    });
  };
  const back = () => {
    if (pending.current) return;
    setNotice(''); setPreview(null); setEnlarged(false); setRevealed(false);
    if (handle.current) delete handle.current.documentKind;
    if (['approve', 'reject'].includes(stage)) setStage('decision');
    else if (['document', 'decision'].includes(stage)) setStage('application');
    else if (stage === 'application') refreshQueue();
    else { erase(); router.dismissTo('/staff'); }
  };
  const driverApplication = application && 'details' in application ? application : null;
  const studentApplication = application && 'identity' in application ? application : null;
  const checks = driver ? driverReviewChecks : reviewChecks;
  const reasons = driver ? driverRejectionReasons : rejectionReasons;
  const completeChecks = (Object.keys(checks) as (ReviewCheck | DriverReviewCheck)[]).every((key) => checked[key]);
  const hasRequired = driverApplication ? driverEvidenceKinds.every((kind) => driverApplication.documentKinds.includes(kind))
    : studentApplication && typeof studentApplication.identity.studentCardHasBack === 'boolean' && requiredEvidence(studentApplication.identity.studentCardHasBack).every((kind) => studentApplication.documentKinds.includes(kind));
  const validUntil = reviewValidityDate(validDate);
  const driverExpiry = driverApplication ? `${driverApplication.details.expiresOn}T23:59:59.999+05:00` : null;
  const clock = useApprovalClock(driverExpiry);
  const driverCurrent = !!driverExpiry && Date.parse(driverExpiry) > clock;
  const driverCapacity = Number(capacity);
  const driverConfirmations = driverApplication && driverCurrent && vehicleTypes.includes(driverApplication.vehicle.type)
    && Number.isInteger(driverCapacity) && driverCapacity >= 1 && driverCapacity <= driverApplication.vehicle.passengerCapacity
    && (driverApplication.vehicle.type !== 'motorcycle' || driverCapacity === 1);
  const canApprove = !!(completeChecks && hasRequired && (driver ? driverConfirmations : validUntil));
  const decide = (decision: 'approved' | 'rejected') => {
    if (pending.current) return;
    if (!application || Date.now() >= leaseEnd.current) { pause(); return; }
    const base = { requestId: application.requestId, operationId: application.decisionOperationId };
    if (decision === 'approved' && !canApprove) return;
    if (decision === 'rejected' && !reason) return;
    decisionPending.current = true;
    void run(async (signal, current) => {
      if (driver) {
        const input: DriverDecisionInput = decision === 'approved' ? { ...base, decision, checks: checked as Record<DriverReviewCheck, boolean>, approvedVehicleTypes: vehicleTypes, approvedCapacity: driverCapacity }
          : { ...base, decision, reasonCode: reason as DriverRejectionReason };
        await recordDriverReviewDecision(client, accountId, input, signal);
      } else {
        const input: DecisionInput = decision === 'approved' ? { ...base, decision, checks: checked as Record<ReviewCheck, boolean>, cardBackRequired: studentApplication!.identity.studentCardHasBack!, validUntil: validUntil! }
          : { ...base, decision, reasonCode: reason as RejectionReason };
        await recordReviewDecision(client, accountId, input, signal);
      }
      if (current()) { erase(); decisionPending.current = false; setNotice(''); setResult(decision); setStage('recorded'); }
    });
  };
  let footer;
  if (paused && canResume) footer = <><Button label={working ? 'Checking access…' : 'Resume review'} disabled={working} onPress={resume} /><Button label="Return to queue" kind="secondary" disabled={working} onPress={refreshQueue} /></>;
  else if (stage === 'queue') footer = <Button label={working ? 'Loading queue...' : 'Refresh queue'} disabled={working} onPress={refreshQueue} />;
  else if (stage === 'expired' || stage === 'recorded') footer = <Button label="Refresh queue" disabled={busy} onPress={refreshQueue} />;
  else if (stage === 'application') footer = <Button label="Record review decision" disabled={busy || !application} onPress={() => { setRevealed(false); setStage('decision'); }} />;
  else if (stage === 'document') footer = <Button label="Return to review" disabled={busy} onPress={back} />;
  else if (stage === 'decision') footer = <><Button label={driver ? 'Approve driver & vehicle' : 'Approve student verification'} disabled={busy || !canApprove} onPress={() => setStage('approve')} /><Button label="Request changes / reject" kind="secondary" disabled={busy} onPress={() => setStage('reject')} /></>;
  else if (stage === 'approve') footer = <><Button label={busy ? 'Saving decision...' : driver ? 'Confirm driver approval' : 'Confirm student approval'} disabled={busy || !canApprove} onPress={() => decide('approved')} /><Button label="Return to review" kind="secondary" disabled={busy} onPress={back} /></>;
  else footer = <><Button label={busy ? 'Saving decision...' : 'Send resubmission request'} disabled={busy || !reason} onPress={() => decide('rejected')} /><Button label="Return to review" kind="secondary" disabled={busy} onPress={back} /></>;
  return <Screen key={`${kind}:${stage}`} testID={driver ? 'screen-staff-driver-review' : 'screen-staff-review'} title={(driver ? driverTitles : titles)[stage]} onBack={back} footer={footer}>
    {working && <ActivityIndicator accessibilityLabel="Loading private review" color={colors.brand} />}
    {paused && <InfoBanner title="Private view cleared">{canResume ? 'Your review choices are saved for this session. Resume review to refresh private access and continue here.' : 'Refresh the queue to load current applications.'}</InfoBanner>}
    {stage === 'queue' && <>
      <AppText variant="label" tone="brandDark">{driver ? 'Driver applications' : 'Student applications'}</AppText>
      {items.map((item) => <ReviewLinkCard key={item.requestId} kind="identity" label={`Review ${item.fullName}`} title={item.fullName} detail={`${item.campusName} · ${item.studentNo}`} disabled={busy} onPress={() => open(item.requestId)} />)}
      {loaded && !items.length && <InfoBanner title="You're all caught up">{driver ? 'No pending driver applications are available in your authorized campuses.' : 'No pending student applications are available in your authorized campuses.'}</InfoBanner>}
      <InfoBanner title="Review manually">Compare evidence with authorized university records. There is no automatic approval.</InfoBanner>
    </>}
    {application && stage === 'application' && <>
      <AppText variant="label" tone="amber">{driver ? 'Driver · pending' : 'Student · pending'}</AppText>
      <ApplicantSummary application={application} />
    </>}
    {stage === 'application' && application && <>
      <Readout label="University email" value={application.email} />
      {studentApplication && <FormCard><AppText variant="label">Private CNIC</AppText><AppText>{revealed ? studentApplication.identity.cnic.replace(/^(\d{5})(\d{7})(\d)$/, '$1-$2-$3') : 'XXXXX-XXXXXXX-X'}</AppText>
        <Button kind="secondary" label={revealed ? 'Hide private identity' : 'Inspect private identity'} disabled={busy} onPress={() => setRevealed(!revealed)} />
        {revealed && <><Readout label="Mobile" value={studentApplication.identity.phone} /><Readout label="Current address" value={Object.values(studentApplication.identity.address).filter(Boolean).join(', ')} /></>}
      </FormCard>}
      {driverApplication && <>
        <FormCard><Readout label="Licence class & expiry" value={`${driverApplication.details.licenceClass} · ${displayLicenceDate(driverApplication.details.expiresOn)}`} />
          <Readout label="Private licence number" value={revealed ? driverApplication.details.licenceNumber : '••••••••'} />
          <Readout label="Private registration plate" value={revealed ? driverApplication.details.plate : '••••••••'} />
          {revealed && driverApplication.details.registeredOwner && <Readout label="Registered owner" value={driverApplication.details.registeredOwner} />}
          <Button kind="secondary" label={revealed ? 'Hide private driver details' : 'Inspect private driver details'} disabled={busy} onPress={() => setRevealed(!revealed)} />
        </FormCard>
        <FormCard><Readout label="Vehicle" value={`${driverApplication.vehicle.model} · ${driverApplication.vehicle.color}`} /><Readout label="Declared total occupants" value={`${driverApplication.vehicle.passengerCapacity + 1}, including driver`} /></FormCard>
      </>}
      <AppText variant="heading">Private documents</AppText>
      {application.documentKinds.map((kind) => <ReviewLinkCard key={kind} label={`Open ${documentLabels[kind]}`} title={documentLabels[kind]} detail="Authorized private preview" kind="evidence" disabled={busy} onPress={() => openDocument(kind)} />)}
      <InfoBanner title="Private access is audited">This view expires after 30 seconds. Returning to the queue clears private information.</InfoBanner>
    </>}
    {stage === 'document' && <>
      {preview && <>
        <AppText variant="label">{documentLabels[preview.kind]}</AppText>
        <PrivateImage uri={preview.uri} enlarged={enlarged} onError={() => { setPreview(null); setNotice('This document could not be displayed. Return to review and reopen it.'); }} />
        <Button kind="secondary" label={enlarged ? 'Fit preview' : 'Enlarge preview'} disabled={busy} onPress={() => setEnlarged(!enlarged)} />
      </>}
      <InfoBanner title="Authorized access · audited">Private preview access expires. There is no public document link or download action.</InfoBanner>
    </>}
    {stage === 'decision' && (application || (paused && canResume)) && <>
      <AppText variant="title">Choose a documented decision.</AppText>
      {application && <AppText tone="muted">{application.fullName} · {application.studentNo}</AppText>}
      <FormCard>{(Object.entries(checks) as [ReviewCheck | DriverReviewCheck, string][]).map(([key, label]) => <Checkbox key={key} label={label} checked={!!checked[key]} disabled={busy} onChange={(value) => setChecked((current) => ({ ...current, [key]: value }))} />)}</FormCard>
      {!driver && <DateField label="Verification valid through (YYYY-MM-DD)" format="iso" value={validDate} onChange={setValidDate} min={pakistanCalendarISO()} disabled={busy} error={validDate && !validUntil ? 'Enter a valid future date from the university records.' : undefined} />}
      {driverApplication && <>
        <FormCard><AppText variant="label">Permitted vehicle types</AppText>{(['car', 'motorcycle'] as const).map(type => <Checkbox key={type} label={type === 'car' ? 'Car permitted by licence' : 'Motorcycle permitted by licence'} checked={vehicleTypes.includes(type)} disabled={busy}
          onChange={value => setVehicleTypes(current => value ? [...current.filter(item => item !== type), type] : current.filter(item => item !== type))} />)}</FormCard>
        <SelectionField label="Approved total occupants" value={capacity} options={Array.from({ length: driverApplication.vehicle.passengerCapacity }, (_, i) => ({ id: String(i + 1), label: `${i + 2} people, including driver` }))} onChange={setCapacity} disabled={busy} />
        {!driverCurrent && <InfoBanner title="Licence expired">Request a current licence before approving driving.</InfoBanner>}
      </>}
      {driver && paused && capacity && <Readout label="Reviewed total occupants" value={`${Number(capacity) + 1}, including driver`} />}
      {driver && paused && vehicleTypes.length > 0 && <Readout label="Permitted vehicle types" value={vehicleTypes.join(', ')} />}
      {!paused && !hasRequired && <InfoBanner title="Evidence incomplete">Approval requires every applicable document side. Request corrected evidence.</InfoBanner>}
      <InfoBanner title="Approve only when every check passes">{driver ? 'Approve only the vehicle classes and safe capacity supported by the evidence. Student approval remains separate.' : 'Approval grants student access. Driver eligibility remains a separate review.'}</InfoBanner>
    </>}
    {stage === 'approve' && application && <>
      <AppText variant="title">{driver ? 'Approve this driver and vehicle?' : 'Grant student access to this account?'}</AppText>
      <ApplicantSummary application={application} />
      {driverApplication ? <><Readout label="Licence valid through" value={`${displayLicenceDate(driverApplication.details.expiresOn)} · Pakistan time`} /><Readout label="Approved total occupants" value={`${driverCapacity + 1}, including driver`} /><Readout label="Permitted vehicle types" value={vehicleTypes.map(type => type === 'car' ? 'Car' : 'Motorcycle').join(', ')} /></> : <Readout label="Valid through" value={`${validDate} · Pakistan time`} />}
      <InfoBanner title={driver ? 'Separate driver approval' : 'Student approval only'}>{driver ? 'Driving requires current student, licence and vehicle approval. This decision is audited and does not change student approval.' : 'Identity, enrollment and address checks are complete. This decision is audited. Driver eligibility remains a separate review.'}</InfoBanner>
    </>}
    {stage === 'reject' && <>
      <SelectionField label={driver ? 'Reason shown to driver' : 'Reason shown to student'} options={Object.entries(reasons).map(([id, label]) => ({ id, label }))} value={reason} disabled={busy} onChange={(value) => setReason(value as RejectionReason | DriverRejectionReason)} />
      {!!reason && <Readout label={driver ? 'Driver guidance' : 'Student guidance'} value={(reasons as Record<string, string>)[reason] ?? ''} />}
      <InfoBanner title="Be specific and actionable">{driver ? 'The driver can submit corrected evidence. Student approval is not changed by this decision.' : 'The student can submit corrected evidence. Access remains restricted until approval.'}</InfoBanner>
    </>}
    {stage === 'recorded' && <><AppText variant="title">A clear decision.{`\n`}A recorded reason.</AppText><InfoBanner title={result === 'approved' ? driver ? 'Driver and vehicle approved' : 'Student verification approved' : 'Resubmission requested'}>The application status is saved and available to the student. The review is recorded in the audit log.</InfoBanner></>}
    {stage === 'expired' && <InfoBanner title="Private view cleared">Refresh the queue to check the latest application status.</InfoBanner>}
    {!!notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="red">{notice}</AppText>}
  </Screen>;
}
function Readout({ label, value }: { label: string; value: string }) {
  return <View style={styles.readout}><AppText variant="label" tone="muted">{label}</AppText><AppText>{value}</AppText></View>;
}
function ApplicantSummary({ application }: { application: ReviewSummary }) {
  return <FormCard><View style={styles.summary}><AppText variant="label">{application.fullName}</AppText><AppText tone="muted">{application.studentNo} · {application.campusName}</AppText><AppText tone="muted">{application.universityName}</AppText></View></FormCard>;
}
function PrivateImage({ uri, enlarged, onError }: { uri: string; enlarged: boolean; onError: () => void }) {
  const [width, setWidth] = useState(300);
  const { colors } = useTheme();
  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={[styles.image, { backgroundColor: colors.surface }]}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ width: width * (enlarged ? 2 : 1) }}>
      <Image source={{ uri }} resizeMode="contain" accessibilityLabel="Private verification document" onError={onError} style={{ width: width * (enlarged ? 2 : 1), height: enlarged ? 840 : 420 }} />
    </ScrollView>
  </View>;
}
const styles = StyleSheet.create({ readout: { gap: 8 }, summary: { gap: 4 }, image: { borderRadius: 20, overflow: 'hidden' } });
