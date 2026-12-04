import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { evidenceLabels, type EvidenceKind, requiredEvidence } from '@/features/verification/evidenceTypes';
import { ReviewLinkCard } from '@/features/verification/ReviewLinkCard';
import { useTheme } from '@/theme/ThemeProvider';
import { loadReviewApplication, loadReviewDocument, loadReviewQueue, recordReviewDecision, rejectionReasons, reviewChecks, reviewValidityDate, StaffReviewError,
  type DecisionInput, type RejectionReason, type ReviewApplication, type ReviewCheck, type ReviewSummary } from './staffReviewRepository';

type Stage = 'queue' | 'application' | 'document' | 'decision' | 'approve' | 'reject' | 'recorded' | 'expired';
const titles: Record<Stage, string> = { queue: 'Verification queue', application: 'Review application', document: 'Secure document review', decision: 'Student review decision',
  approve: 'Confirm student approval', reject: 'Request changes or reject', recorded: 'Decision recorded', expired: 'Private review paused' };
export function StaffReviewScreen() {
  const { ready, client, account } = useAuth();
  const router = useRouter();
  if (!ready) return <Screen title="Verification queue"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!client || !account) return <Screen title="Verification queue" footer={<Button label="Sign in" onPress={() => router.replace('/sign-in')} />}><InfoBanner title="Sign in to continue">Use your provisioned staff account and authenticator.</InfoBanner></Screen>;
  return <StaffReviewForm key={account.id} client={client} accountId={account.id} />;
}
function StaffReviewForm({ client, accountId }: { client: SupabaseClient; accountId: string }) {
  const router = useRouter(), { colors } = useTheme();
  const [stage, setStage] = useState<Stage>('queue'), [items, setItems] = useState<ReviewSummary[]>([]);
  const [application, setApplication] = useState<ReviewApplication | null>(null);
  const [preview, setPreview] = useState<{ uri: string; kind: EvidenceKind } | null>(null), [enlarged, setEnlarged] = useState(false);
  const [revealed, setRevealed] = useState(false), [checked, setChecked] = useState<Partial<Record<ReviewCheck, boolean>>>({});
  const [validDate, setValidDate] = useState(''), [reason, setReason] = useState<RejectionReason | ''>('');
  const [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [loaded, setLoaded] = useState(false);
  const [result, setResult] = useState<'approved' | 'rejected' | null>(null);
  const active = useRef(false), generation = useRef(0), pending = useRef(false), decisionPending = useRef(false);
  const controller = useRef<AbortController | null>(null), expiry = useRef<ReturnType<typeof setTimeout> | null>(null), leaseEnd = useRef(0);

  const erase = useCallback(() => {
    generation.current++; controller.current?.abort(); controller.current = null;
    if (expiry.current) clearTimeout(expiry.current); expiry.current = null; leaseEnd.current = 0;
    pending.current = false; setBusy(false); setItems([]); setLoaded(false); setApplication(null); setPreview(null); setRevealed(false);
    setChecked({}); setValidDate(''); setReason(''); setResult(null); setEnlarged(false);
  }, []);
  const pause = useCallback(() => {
    if (!active.current) return;
    const uncertain = decisionPending.current;
    erase(); decisionPending.current = false; setStage('expired');
    setNotice(uncertain ? 'A decision in progress may have completed. Refresh the queue before reviewing again.' : 'Private information was cleared. Refresh the queue to continue.');
  }, [erase]);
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
      const data = await loadReviewQueue(client, accountId, signal);
      if (current()) { setItems(data.items); setLoaded(true); lease(data.expiresAt); }
    });
  }, [accountId, client, erase, lease, run]);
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
      const data = await loadReviewApplication(client, accountId, requestId, signal);
      if (current()) { setApplication(data); lease(data.expiresAt); }
    });
  };
  const openDocument = (kind: EvidenceKind) => {
    if (!application) return;
    setPreview(null); setEnlarged(false); setStage('document');
    void run(async (signal, current) => {
      const data = await loadReviewDocument(client, accountId, application.requestId, kind, signal);
      if (current()) { lease(data.expiresAt); setPreview({ uri: data.uri, kind }); }
    });
  };
  const back = () => {
    if (pending.current) return;
    setNotice(''); setPreview(null); setEnlarged(false); setRevealed(false);
    if (['approve', 'reject'].includes(stage)) setStage('decision');
    else if (['document', 'decision'].includes(stage)) setStage('application');
    else if (stage === 'application') refreshQueue();
    else { erase(); router.dismissTo('/staff'); }
  };
  const completeChecks = (Object.keys(reviewChecks) as ReviewCheck[]).every((key) => checked[key]);
  const hasRequired = application && typeof application.identity.studentCardHasBack === 'boolean' && requiredEvidence(application.identity.studentCardHasBack).every((kind) => application.documentKinds.includes(kind));
  const validUntil = reviewValidityDate(validDate);
  const decide = (decision: 'approved' | 'rejected') => {
    if (pending.current) return;
    if (!application || Date.now() >= leaseEnd.current) { pause(); return; }
    let input: DecisionInput;
    const base = { requestId: application.requestId, operationId: application.decisionOperationId };
    if (decision === 'approved') {
      if (!completeChecks || !hasRequired || !validUntil) return;
      input = { ...base, decision, checks: checked as Record<ReviewCheck, boolean>, cardBackRequired: application.identity.studentCardHasBack!, validUntil };
    } else { if (!reason) return; input = { ...base, decision, reasonCode: reason }; }
    decisionPending.current = true;
    void run(async (signal, current) => {
      await recordReviewDecision(client, accountId, input, signal);
      if (current()) { erase(); decisionPending.current = false; setNotice(''); setResult(decision); setStage('recorded'); }
    });
  };
  let footer;
  if (stage === 'queue') footer = <Button label={busy ? 'Loading queue...' : 'Refresh queue'} disabled={busy} onPress={refreshQueue} />;
  else if (stage === 'expired' || stage === 'recorded') footer = <Button label="Refresh queue" disabled={busy} onPress={refreshQueue} />;
  else if (stage === 'application') footer = <Button label="Record review decision" disabled={busy || !application} onPress={() => { setRevealed(false); setStage('decision'); }} />;
  else if (stage === 'document') footer = <Button label="Return to review" disabled={busy} onPress={back} />;
  else if (stage === 'decision') footer = <><Button label="Approve student verification" disabled={busy || !completeChecks || !hasRequired || !validUntil} onPress={() => setStage('approve')} /><Button label="Request changes / reject" kind="secondary" disabled={busy} onPress={() => setStage('reject')} /></>;
  else if (stage === 'approve') footer = <><Button label={busy ? 'Saving decision...' : 'Confirm student approval'} disabled={busy} onPress={() => decide('approved')} /><Button label="Return to review" kind="secondary" disabled={busy} onPress={back} /></>;
  else footer = <><Button label={busy ? 'Saving decision...' : 'Send resubmission request'} disabled={busy || !reason} onPress={() => decide('rejected')} /><Button label="Return to review" kind="secondary" disabled={busy} onPress={back} /></>;
  return <Screen testID="screen-staff-review" title={titles[stage]} onBack={back} footer={footer}>
    {busy && <ActivityIndicator accessibilityLabel="Loading private review" color={colors.brand} />}
    {stage === 'queue' && <>
      <AppText variant="label" tone="brandDark">Student applications</AppText>
      {items.map((item) => <ReviewLinkCard key={item.requestId} kind="identity" label={`Review ${item.fullName}`} title={item.fullName} detail={`${item.campusName} · ${item.studentNo}`} disabled={busy} onPress={() => open(item.requestId)} />)}
      {loaded && !items.length && <InfoBanner title="You're all caught up">No pending student applications are available in your authorized campuses.</InfoBanner>}
      <InfoBanner title="Review manually">Compare evidence with authorized university records. There is no automatic approval.</InfoBanner>
    </>}
    {application && stage === 'application' && <>
      <AppText variant="label" tone="amber">Student · pending</AppText>
      <ApplicantSummary application={application} />
    </>}
    {stage === 'application' && application && <>
      <Readout label="University email" value={application.email} />
      <FormCard><AppText variant="label">Private CNIC</AppText><AppText>{revealed ? application.identity.cnic.replace(/^(\d{5})(\d{7})(\d)$/, '$1-$2-$3') : 'XXXXX-XXXXXXX-X'}</AppText>
        <Button kind="secondary" label={revealed ? 'Hide private identity' : 'Inspect private identity'} disabled={busy} onPress={() => setRevealed(!revealed)} />
        {revealed && <><Readout label="Mobile" value={application.identity.phone} /><Readout label="Current address" value={Object.values(application.identity.address).filter(Boolean).join(', ')} /></>}
      </FormCard>
      <AppText variant="heading">Private documents</AppText>
      {application.documentKinds.map((kind) => <ReviewLinkCard key={kind} label={`Open ${evidenceLabels[kind]}`} title={evidenceLabels[kind]} detail="Authorized private preview" kind="evidence" disabled={busy} onPress={() => openDocument(kind)} />)}
      <InfoBanner title="Private access is audited">This view expires after 30 seconds. Returning to the queue clears private information.</InfoBanner>
    </>}
    {stage === 'document' && <>
      {preview && <>
        <AppText variant="label">{evidenceLabels[preview.kind]}</AppText>
        <PrivateImage uri={preview.uri} enlarged={enlarged} onError={() => { setPreview(null); setNotice('This document could not be displayed. Return to review and reopen it.'); }} />
        <Button kind="secondary" label={enlarged ? 'Fit preview' : 'Enlarge preview'} disabled={busy} onPress={() => setEnlarged(!enlarged)} />
      </>}
      <InfoBanner title="Authorized access · audited">Private preview access expires. There is no public document link or download action.</InfoBanner>
    </>}
    {stage === 'decision' && application && <>
      <AppText variant="title">Choose a documented decision.</AppText>
      <AppText tone="muted">{application.fullName} · {application.studentNo}</AppText>
      <FormCard>{(Object.entries(reviewChecks) as [ReviewCheck, string][]).map(([key, label]) => <Checkbox key={key} label={label} checked={!!checked[key]} disabled={busy} onChange={(value) => setChecked((current) => ({ ...current, [key]: value }))} />)}</FormCard>
      <Field surface label="Verification valid through (YYYY-MM-DD)" placeholder="YYYY-MM-DD" value={validDate} onChangeText={setValidDate} maxLength={10} autoCorrect={false} autoCapitalize="none" editable={!busy} error={validDate && !validUntil ? 'Enter a valid future date from the university records.' : undefined} />
      {!hasRequired && <InfoBanner title="Evidence incomplete">Approval requires every applicable document side. Request corrected evidence.</InfoBanner>}
      <InfoBanner title="Approve only when every check passes">Approval grants student access. Driver eligibility remains a separate review.</InfoBanner>
    </>}
    {stage === 'approve' && application && <>
      <AppText variant="title">Grant student access to this account?</AppText>
      <ApplicantSummary application={application} />
      <Readout label="Valid through" value={`${validDate} · Pakistan time`} />
      <InfoBanner title="Student approval only">Identity, enrollment and address checks are complete. This decision is audited. Driver eligibility remains a separate review.</InfoBanner>
    </>}
    {stage === 'reject' && <>
      <SelectionField label="Reason shown to student" options={Object.entries(rejectionReasons).map(([id, label]) => ({ id, label }))} value={reason} disabled={busy} onChange={(value) => setReason(value as RejectionReason)} />
      {!!reason && <Readout label="Student guidance" value={rejectionReasons[reason]} />}
      <InfoBanner title="Be specific and actionable">The student can submit corrected evidence. Access remains restricted until approval.</InfoBanner>
    </>}
    {stage === 'recorded' && <><AppText variant="title">A clear decision.{`\n`}A recorded reason.</AppText><InfoBanner title={result === 'approved' ? 'Student verification approved' : 'Resubmission requested'}>The application status is saved and available to the student. The review is recorded in the audit log.</InfoBanner></>}
    {stage === 'expired' && <InfoBanner title="Private view cleared">Refresh the queue to check the latest application status.</InfoBanner>}
    {!!notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="red">{notice}</AppText>}
  </Screen>;
}
function Readout({ label, value }: { label: string; value: string }) {
  return <View style={styles.readout}><AppText variant="label" tone="muted">{label}</AppText><AppText>{value}</AppText></View>;
}
function ApplicantSummary({ application }: { application: ReviewApplication }) {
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
