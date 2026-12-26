import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Platform } from 'react-native';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { DateField } from '@/components/DateField';
import { pakistanCalendarISO } from '@/components/calendarDates';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { studentAccess } from '@/features/portal/portalStatus';
import { useApprovalClock } from '@/features/portal/useApprovalClock';
import { chooseEvidence, disposeEvidence } from '@/features/verification/evidenceFiles';
import { EvidenceInputError, type EvidencePhoto } from '@/features/verification/evidenceTypes';
import { EvidenceTile } from '@/features/verification/EvidenceTile';
import { PhotoPreviewDialog, PhotoSourceDialog } from '@/features/verification/PhotoDialogs';
import { ReviewLinkCard } from '@/features/verification/ReviewLinkCard';
import { useTheme } from '@/theme/ThemeProvider';
import { displayLicenceDate, driverDraftErrors, driverEvidenceKinds, driverEvidenceLabels, DriverSubmissionError, emptyDriverDraft, loadDriverSnapshot, submitDriverApplication,
  type DriverDraft, type DriverEvidenceKind, type DriverPhotos, type DriverSnapshot } from './driverRepository';

type Stage = 'overview' | 'licence' | 'vehicle' | 'review';
const titles: Record<Stage, string> = { overview: 'Share your commute', licence: 'Your driving licence', vehicle: 'Add your vehicle', review: 'Review driver application' };

export function DriverApplicationScreen() {
  const { account, ready, client } = useAuth();
  if (!ready) return <Screen title="Driver application"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!account || !client) return <Redirect href="/sign-in" />;
  return <DriverApplication key={account.id} client={client} accountId={account.id} />;
}
function DriverApplication({ client, accountId }: { client: SupabaseClient; accountId: string }) {
  const router = useRouter(), { colors } = useTheme();
  const [snapshot, setSnapshot] = useState<DriverSnapshot | null>(null), [loading, setLoading] = useState(true), [failed, setFailed] = useState(false);
  const [stage, setStage] = useState<Stage>('overview'), [draft, setDraft] = useState<DriverDraft>(emptyDriverDraft);
  const [vehicleId, setVehicleId] = useState<string | null>(null), [photos, setPhotos] = useState<DriverPhotos>({});
  const [source, setSource] = useState<DriverEvidenceKind | null>(null), [preview, setPreview] = useState<DriverEvidenceKind | null>(null);
  const [consent, setConsent] = useState(false), [attempted, setAttempted] = useState(false), [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(''), [uncertain, setUncertain] = useState(false), [confirmedPending, setConfirmedPending] = useState(false);
  const active = useRef(false), generation = useRef(0), pending = useRef(false), picking = useRef(false), uploading = useRef(false);
  const workGeneration = useRef(0);
  const photoRef = useRef<DriverPhotos>({}), controller = useRef<AbortController | null>(null);
  const now = useApprovalClock(snapshot?.profile?.verification_valid_until);
  const errors = driverDraftErrors(draft, now);
  const studentApproved = studentAccess(snapshot?.profile ?? null, now).approved;
  const status = snapshot?.credential?.status;
  const underReview = confirmedPending || status === 'pending';
  const locked = status === 'suspended' || status === 'revoked';
  const clearPrivate = useCallback(() => {
    for (const photo of Object.values(photoRef.current)) if (photo) disposeEvidence(photo);
    photoRef.current = {}; setPhotos({}); setDraft(emptyDriverDraft); setConsent(false); setSource(null); setPreview(null); setAttempted(false);
  }, []);
  const refresh = useCallback(async () => {
    const revision = ++generation.current;
    controller.current?.abort(); const abort = new AbortController(); controller.current = abort;
    const timer = setTimeout(() => abort.abort(), 15000);
    clearPrivate(); setStage('overview'); setLoading(true); setFailed(false);
    try {
      const data = await loadDriverSnapshot(client, accountId, abort.signal);
      if (active.current && revision === generation.current) { setSnapshot(data); setConfirmedPending(false); setUncertain(false); }
    } catch { if (active.current && revision === generation.current) setFailed(true); }
    finally { clearTimeout(timer); if (active.current && revision === generation.current) { controller.current = null; setLoading(false); } }
  }, [client, accountId, clearPrivate]);
  useFocusEffect(useCallback(() => {
    active.current = true; void refresh();
    const hide = () => {
      if (picking.current) { setPreview(null); return; }
      generation.current++; workGeneration.current++; controller.current?.abort(); clearPrivate(); setStage('overview');
      if (uploading.current) setUncertain(true);
      pending.current = false; setBusy(false);
    };
    const state = AppState.addEventListener('change', (value) => {
      if (value !== 'active') hide(); else if (!picking.current) void refresh();
    });
    const visibility = () => { if (picking.current) return; if (document.visibilityState !== 'visible') hide(); else void refresh(); };
    if (Platform.OS === 'web') { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', hide); }
    return () => {
      active.current = false; generation.current++; workGeneration.current++; pending.current = false; setBusy(false); controller.current?.abort(); clearPrivate(); setSnapshot(null); state.remove();
      if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', hide); }
    };
  }, [refresh, clearPrivate]));

  function update<Key extends keyof DriverDraft>(key: Key, value: DriverDraft[Key]) { setDraft((current) => ({ ...current, [key]: value })); setConsent(false); setNotice(''); }
  function setPhoto(kind: DriverEvidenceKind, photo?: EvidencePhoto) {
    if (photoRef.current[kind]) disposeEvidence(photoRef.current[kind]!);
    const next = { ...photoRef.current }; if (photo) next[kind] = photo; else delete next[kind];
    photoRef.current = next; setPhotos(next); setConsent(false); setNotice('');
  }
  async function pick(method: 'camera' | 'library') {
    const kind = source; if (!kind || pending.current) return;
    const revision = generation.current;
    setSource(null); pending.current = true; picking.current = true; setBusy(true); setNotice('');
    try {
      const photo = await chooseEvidence(method);
      if (photo) { if (active.current && revision === generation.current) setPhoto(kind, photo); else disposeEvidence(photo); }
    } catch (error) { if (active.current && revision === generation.current) setNotice(error instanceof EvidenceInputError ? error.message : 'This photo could not be opened. Choose another.'); }
    finally { picking.current = false; if (active.current && revision === generation.current) { pending.current = false; setBusy(false); } }
  }
  const back = useCallback(() => {
    if (pending.current) return;
    if (stage === 'review') { setStage('vehicle'); setAttempted(false); return; }
    if (stage === 'vehicle') { setStage('licence'); setAttempted(false); return; }
    const leave = () => { clearPrivate(); router.dismissTo('/requests'); };
    if (stage === 'licence' && (draft.licenceNumber || draft.plate || Object.keys(photoRef.current).length)) {
      if (Platform.OS === 'web') { if (window.confirm('Discard this unsent driver application? Private details and photos are not saved on this device.')) leave(); }
      else Alert.alert('Discard application?', 'Your unsent private details and photos will be cleared.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Discard', style: 'destructive', onPress: leave }]);
    } else leave();
  }, [stage, draft.licenceNumber, draft.plate, clearPrivate, router]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => subscription.remove();
  }, [back]);
  function start() {
    if (!snapshot || !studentApproved || locked || underReview || uncertain) return;
    const editable = snapshot.vehicles.filter((vehicle) => !['pending', 'suspended', 'revoked'].includes(vehicle.status));
    const selected = editable.find((vehicle) => vehicle.id === snapshot.request?.vehicle_id) ?? editable[0];
    if (!selected && snapshot.vehicles.filter((vehicle) => vehicle.status !== 'revoked').length >= 3) { setNotice('Your current vehicles need review. Contact your university reviewer before adding another.'); return; }
    setVehicleId(selected?.id ?? null);
    setDraft({ ...emptyDriverDraft, licenceClass: snapshot.credential?.licence_class ?? '', expiry: displayLicenceDate(snapshot.credential?.expires_on ?? ''),
      ...(selected ? { vehicleType: selected.vehicle_type, model: selected.model, color: selected.color, capacity: String(selected.passenger_capacity) } : {}) });
    setStage('licence'); setNotice(''); setAttempted(false);
  }
  function next() {
    setAttempted(true); setNotice('');
    const keys: (keyof typeof errors)[] = stage === 'licence' ? ['licenceNumber', 'licenceClass', 'expiry'] : ['model', 'color', 'plate', 'capacity'];
    if (keys.some((key) => errors[key])) return;
    const kinds = stage === 'licence' ? driverEvidenceKinds.slice(0, 2) : driverEvidenceKinds.slice(2);
    if (kinds.some((kind) => !photos[kind])) { setNotice('Add both required photos before continuing.'); return; }
    setAttempted(false); setStage(stage === 'licence' ? 'vehicle' : 'review');
  }
  async function submit() {
    if (pending.current || uncertain || !consent || !studentApproved) return;
    if (Object.values(errors).some(Boolean) || driverEvidenceKinds.some((kind) => !photos[kind])) { setNotice('Check every driver detail and all four photos.'); return; }
    pending.current = true; uploading.current = true; setBusy(true); setNotice('');
    const revision = generation.current, work = workGeneration.current, abort = new AbortController(); controller.current = abort;
    const timer = setTimeout(() => abort.abort(), 90000);
    try {
      await submitDriverApplication(client, accountId, draft, vehicleId, photos, consent, abort.signal);
      if (active.current && revision === generation.current) { setConfirmedPending(true); setStage('overview'); await refresh(); }
    } catch (error) {
      if (active.current && revision === generation.current) {
        const unknown = error instanceof DriverSubmissionError ? error.uncertain : true;
        setUncertain(unknown); setStage(unknown ? 'overview' : 'licence');
        setNotice(error instanceof DriverSubmissionError ? error.message : 'Submission could not be confirmed. Refresh driver status before trying again.');
      }
    } finally {
      clearTimeout(timer); uploading.current = false;
      if (active.current && work === workGeneration.current) { clearPrivate(); pending.current = false; setBusy(false); }
    }
  }
  const tile = (kind: DriverEvidenceKind) => <EvidenceTile key={kind} kind={kind} label={driverEvidenceLabels[kind]} photo={photos[kind]} onAdd={setSource} onPreview={setPreview} onRemove={setPhoto} disabled={busy} />;
  let footer;
  if (loading) footer = undefined;
  else if (stage !== 'overview') footer = stage === 'review'
    ? <Button label={busy ? 'Submitting…' : 'Submit driver application'} disabled={busy || uncertain || !consent || !studentApproved} onPress={() => void submit()} />
    : <Button label={stage === 'licence' ? 'Continue to vehicle' : 'Review application'} disabled={busy} onPress={next} />;
  else footer = <><Button label="Back to home" onPress={() => router.dismissTo('/home')} disabled={busy} />
    <Button label="Refresh driver status" kind="secondary" disabled={busy} onPress={() => { setNotice(''); void refresh(); }} /></>;
  return <>
    <Screen key={stage} testID="screen-driver-application" title={underReview && stage === 'overview' ? 'Driver review pending' : titles[stage]} subtitle={stage !== 'overview' ? `DRIVER APPLICATION · ${stage === 'licence' ? 1 : stage === 'vehicle' ? 2 : 3} OF 3` : undefined} onBack={back} footer={footer}>
      {loading ? <ActivityIndicator accessibilityLabel="Loading driver status" color={colors.brand} /> : failed && !confirmedPending ? <InfoBanner title="Driver status unavailable">Your status could not be loaded. Refresh to try again.</InfoBanner> : stage === 'overview' ? <>
        {underReview ? <><AppText variant="title">Thanks for sharing the road.</AppText><InfoBanner title="Your application is under review">Your university is reviewing your licence and vehicle evidence. You can return home and check here later.</InfoBanner></>
          : uncertain ? <InfoBanner title="Check your application status">Your changes may already be saved. Refresh driver status before applying again.</InfoBanner>
          : locked ? <><InfoBanner title="Driver access needs review">Contact your university team before reapplying.</InfoBanner><Button label="Contact university team" kind="secondary" onPress={() => router.push('/account-support')} /></>
            : !studentApproved ? <><AppText variant="title">A spare seat. A shared journey.</AppText><InfoBanner title="Student approval comes first">Apply for student access from Requests. Once approved, you can apply to drive here.</InfoBanner><Button label="View student request" kind="secondary" onPress={() => router.push(snapshot?.profile && !['draft', 'rejected'].includes(snapshot.profile.verification_status) ? '/verification/complete' : '/verification/profile')} /></>
              : <>
                <AppText variant="title">{status === 'verified' && snapshot?.eligible ? 'Your driver application is approved.' : 'A spare seat. A shared journey.'}</AppText>
                {status === 'verified' && <InfoBanner title={snapshot?.eligible ? 'Driver approved' : 'Driver approval needs attention'}>{snapshot?.eligible ? 'Your licence and a vehicle are approved. You can offer a ride from Home.' : 'Your licence, student access or vehicle may need renewal. Your reviewer can help.'}</InfoBanner>}
                {status === 'rejected' && <InfoBanner title="Update your driver application">{snapshot?.request?.review_reason || 'Check your evidence and submit a new application.'}</InfoBanner>}
                <FormCard><AppText variant="label">Valid driving licence</AppText><AppText tone="muted">Both sides, number, expiry and vehicle class.</AppText><AppText variant="label">Your vehicle</AppText><AppText tone="muted">Details, registration evidence and a clear photo.</AppText></FormCard>
                <Button label={status === 'verified' ? 'Update driver details' : status === 'rejected' ? 'Update driver application' : status === 'draft' ? 'Continue driver application' : 'Apply to drive'} onPress={start} disabled={uncertain || busy} />
              </>}
        <AppText tone="muted">Student and driver approvals are separate. Applying to drive does not change your student approval.</AppText>
      </> : <>
        {stage === 'licence' && <>
          <Field surface label="Licence number" value={draft.licenceNumber} onChangeText={(value) => update('licenceNumber', value)} maxLength={80} secureTextEntry autoComplete="off" autoCorrect={false} editable={!busy} error={attempted ? errors.licenceNumber : undefined} />
          <DateField label="Expiry date" value={draft.expiry} onChange={value => update('expiry', value)} min={pakistanCalendarISO()} disabled={busy} error={attempted ? errors.expiry : undefined} />
          <Field surface label="Permitted vehicle class" placeholder="As printed on your licence" value={draft.licenceClass} onChangeText={(value) => update('licenceClass', value)} maxLength={80} autoCorrect={false} editable={!busy} error={attempted ? errors.licenceClass : undefined} />
          {driverEvidenceKinds.slice(0, 2).map(tile)}
        </>}
        {stage === 'vehicle' && <>
          {!!snapshot?.vehicles.length && <SelectionField label="Vehicle" value={vehicleId ?? 'new'} options={[
            ...snapshot.vehicles.filter((vehicle) => !['pending', 'suspended', 'revoked'].includes(vehicle.status)).map((vehicle) => ({ id: vehicle.id, label: `${vehicle.model} · ${vehicle.color}` })),
            ...(snapshot.vehicles.filter((vehicle) => vehicle.status !== 'revoked').length < 3 ? [{ id: 'new', label: 'Add another vehicle' }] : []),
          ]} onChange={(id) => {
            const selected = snapshot.vehicles.find((vehicle) => vehicle.id === id);
            setVehicleId(selected?.id ?? null); update('plate', '');
            setDraft((current) => ({ ...current, vehicleType: selected?.vehicle_type ?? 'car', model: selected?.model ?? '', color: selected?.color ?? '', capacity: selected ? String(selected.passenger_capacity) : '', plate: '' }));
            setPhoto('vehicle_registration'); setPhoto('vehicle_photo');
          }} disabled={busy} />}
          <SelectionField label="Vehicle type" options={[{ id: 'car', label: 'Car' }, { id: 'motorcycle', label: 'Motorcycle' }]} value={draft.vehicleType} onChange={(value) => { update('vehicleType', value as DriverDraft['vehicleType']); update('capacity', value === 'motorcycle' ? '1' : ''); }} disabled={busy} />
          <Field surface label="Make & model" value={draft.model} onChangeText={(value) => update('model', value)} maxLength={100} editable={!busy} error={attempted ? errors.model : undefined} />
          <Field surface label="Color" value={draft.color} onChangeText={(value) => update('color', value)} maxLength={40} editable={!busy} error={attempted ? errors.color : undefined} />
          <Field surface label="Registration plate" value={draft.plate} onChangeText={(value) => update('plate', value)} maxLength={32} secureTextEntry autoComplete="off" autoCorrect={false} editable={!busy} error={attempted ? errors.plate : undefined} />
          <SelectionField label="Total occupants" options={Array.from({ length: draft.vehicleType === 'motorcycle' ? 1 : 8 }, (_, i) => ({ id: String(i + 1), label: `${i + 2} people, including driver` }))} value={draft.capacity} onChange={(value) => update('capacity', value)} disabled={busy} error={attempted ? errors.capacity : undefined} />
          {driverEvidenceKinds.slice(2).map(tile)}
        </>}
        {stage === 'review' && <>
          <ReviewLinkCard kind="identity" label="Edit licence details" title={`Licence · ${draft.licenceClass}`} detail={`Expires ${draft.expiry}`} onPress={() => { setStage('licence'); setConsent(false); }} disabled={busy} />
          <ReviewLinkCard kind="evidence" label="Edit vehicle details" title={`${draft.model} · ${draft.color}`} detail={`${Number(draft.capacity) + 1} total occupants · registration supplied`} onPress={() => { setStage('vehicle'); setConsent(false); }} disabled={busy} />
          <Checkbox label="I confirm this licence belongs to me, I am authorized to use this vehicle, and all details and photos are accurate. I consent to university review." checked={consent} onChange={setConsent} disabled={busy} />
        </>}
        {(stage === 'vehicle' || stage === 'review') && <AppText tone="muted">Submitting updated details requires driver and vehicle review before you can offer rides.</AppText>}
      </>}
      {uncertain && stage !== 'overview' && <Button label="Refresh driver status" kind="secondary" disabled={busy} onPress={() => void refresh()} />}
      {!!notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="red">{notice}</AppText>}
    </Screen>
    <PhotoSourceDialog kind={source} label={source ? driverEvidenceLabels[source] : undefined} onClose={() => setSource(null)} onChoose={(method) => void pick(method)} />
    <PhotoPreviewDialog kind={preview} label={preview ? driverEvidenceLabels[preview] : undefined} photo={preview ? photos[preview] : undefined} onClose={() => setPreview(null)} onReplace={() => { setPreview(null); setSource(preview); setConsent(false); }} />
  </>;
}
