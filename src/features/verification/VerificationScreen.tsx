import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { chooseEvidence, disposeEvidence } from './evidenceFiles';
import { EvidenceInputError, requiredEvidence, type EvidenceKind, type EvidenceMap, type EvidencePhoto } from './evidenceTypes';
import { EvidenceTile } from './EvidenceTile';
import { PhotoPreviewDialog, PhotoSourceDialog } from './PhotoDialogs';
import { ReviewLinkCard } from './ReviewLinkCard';
import { getVerificationProfile, privateDraftErrors, SubmissionError, submitVerification, type PrivateDraft, type VerificationProfile } from './verificationRepository';
import { useApprovalClock } from '@/features/portal/useApprovalClock';

const emptyDraft: PrivateDraft = { cnic: '', phone: '', house: '', street: '', area: '', city: '', postalCode: '' };
const titles = ['Private identity', 'Verify your documents', 'Confirm your address', 'Review & consent'] as const;

export function VerificationScreen() {
  const { account, client, ready } = useAuth();
  const router = useRouter();
  if (!ready) return <Screen title="Student verification"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!account || !client) return <Screen title="Student verification" footer={<Button label="Sign in" onPress={() => router.replace('/sign-in')} />}>
    <InfoBanner title="Sign in to continue">Verification is available only to your own account.</InfoBanner>
  </Screen>;
  return <VerificationForm key={account.id} client={client} accountId={account.id} />;
}

function VerificationForm({ client, accountId }: { client: SupabaseClient; accountId: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  const [profile, setProfile] = useState<VerificationProfile | null>(null);
  const [loading, setLoading] = useState(true), [loadFailed, setLoadFailed] = useState(false);
  const [step, setStep] = useState(0), [draft, setDraft] = useState<PrivateDraft>(emptyDraft);
  const [photos, setPhotos] = useState<EvidenceMap>({});
  const [hasBack, setHasBack] = useState(true), [addressConfirmed, setAddressConfirmed] = useState(false);
  const [detailsAccurate, setDetailsAccurate] = useState(false), [consentAccepted, setConsentAccepted] = useState(false);
  const [showAlternative, setShowAlternative] = useState(false), [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [uncertain, setUncertain] = useState(false);
  const [sourceKind, setSourceKind] = useState<EvidenceKind | null>(null), [previewKind, setPreviewKind] = useState<EvidenceKind | null>(null);
  const photoRef = useRef<EvidenceMap>({}), active = useRef(true), pending = useRef(false), controller = useRef<AbortController | null>(null);
  const errors = privateDraftErrors(draft);
  const status = profile?.verification_status;
  const now = useApprovalClock(profile?.verification_valid_until);
  const renewal = status === 'verified' && !(profile?.verification_valid_until && Date.parse(profile.verification_valid_until) > now);
  const statusView = !!status && !['draft', 'rejected'].includes(status);
  const clearPrivate = useCallback(() => {
    for (const photo of Object.values(photoRef.current)) if (photo) disposeEvidence(photo);
    photoRef.current = {};
    if (active.current) { setPhotos({}); setDraft(emptyDraft); setAddressConfirmed(false); setDetailsAccurate(false); setConsentAccepted(false); setPreviewKind(null); setSourceKind(null); }
  }, []);
  useEffect(() => {
    active.current = true;
    let current = true;
    void getVerificationProfile(client, accountId).then((data) => { if (current) setProfile(data); })
      .catch(() => { if (current) setLoadFailed(true); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; active.current = false; controller.current?.abort(); clearPrivate(); };
  }, [client, accountId, clearPrivate]);
  const back = useCallback(() => {
    if (pending.current) return;
    if (step > 0 && !statusView) { setStep((value) => value - 1); setAttempted(false); setNotice(''); return; }
    if (!statusView && (draft.cnic || draft.phone || Object.keys(photoRef.current).length)) {
      const discard = () => { clearPrivate(); router.dismissTo('/verification/profile'); };
      if (Platform.OS === 'web') { if (window.confirm('Discard this private verification draft? It is not saved on this device.')) discard(); }
      else Alert.alert('Discard private draft?', 'Your unsent details and photos will be removed from this draft.', [{ text: 'Keep editing', style: 'cancel' }, { text: 'Discard', style: 'destructive', onPress: discard }]);
    } else router.dismissTo(statusView ? '/requests' : '/verification/profile');
  }, [step, statusView, draft.cnic, draft.phone, clearPrivate, router]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => subscription.remove();
  }, [back]);
  function update(key: keyof PrivateDraft, value: string) {
    setDraft((current) => ({ ...current, [key]: value })); setNotice(''); setDetailsAccurate(false); setConsentAccepted(false);
    if (['house', 'street', 'area', 'city', 'postalCode'].includes(key)) setAddressConfirmed(false);
  }
  function setPhoto(kind: EvidenceKind, photo?: EvidencePhoto) {
    const old = photoRef.current[kind]; if (old) disposeEvidence(old);
    const next = { ...photoRef.current }; if (photo) next[kind] = photo; else delete next[kind];
    photoRef.current = next; setPhotos(next); setNotice(''); setDetailsAccurate(false); setConsentAccepted(false);
  }
  async function pick(source: 'camera' | 'library') {
    const kind = sourceKind;
    if (!kind || pending.current) return;
    setSourceKind(null); pending.current = true; setBusy(true); setNotice('');
    try {
      const photo = await chooseEvidence(source);
      if (photo) { if (active.current) setPhoto(kind, photo); else disposeEvidence(photo); }
    } catch (error) { if (active.current) setNotice(error instanceof EvidenceInputError ? error.message : 'The photo could not be opened. Please choose another.'); }
    finally { pending.current = false; if (active.current) setBusy(false); }
  }
  async function refresh() {
    if (pending.current) return;
    pending.current = true; setBusy(true); setNotice('');
    try {
      const data = await getVerificationProfile(client, accountId);
      if (!active.current) return;
      setProfile(data); setLoadFailed(false); setUncertain(false);
      if (statusView && data && ['draft', 'rejected'].includes(data.verification_status)) { setStep(0); setAttempted(false); }
      if (data && !['draft', 'rejected'].includes(data.verification_status)) clearPrivate();
      else if (uncertain) setNotice('No submission is confirmed yet. An ongoing upload may require waiting before you try again.');
    } catch { if (active.current) { setLoadFailed(true); setNotice('Verification status could not be loaded. Please try again.'); } }
    finally { pending.current = false; if (active.current) { setBusy(false); setLoading(false); } }
  }
  function next() {
    setAttempted(true); setNotice('');
    if (step === 0 && Object.values(errors).some(Boolean)) return;
    if (step === 1 && requiredEvidence(hasBack).filter((kind) => kind !== 'address_proof').some((kind) => !photos[kind])) {
      setNotice('Add both CNIC sides and all applicable student-card sides.'); return;
    }
    if (step === 2 && (!addressConfirmed || !photos.address_proof)) { setNotice('Confirm your current address and add supporting evidence.'); return; }
    setStep((value) => Math.min(value + 1, 3)); setAttempted(false);
  }
  async function submit() {
    if (pending.current || uncertain || !detailsAccurate || !consentAccepted || !addressConfirmed) return;
    if (Object.values(errors).some(Boolean) || requiredEvidence(hasBack).some((kind) => !photos[kind])) { setNotice('Check your private details and every required photo.'); return; }
    pending.current = true; setBusy(true); setNotice('');
    const abort = new AbortController(); controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 90000);
    try {
      await submitVerification(client, accountId, draft, photos, hasBack, { consentAccepted, addressConfirmed, detailsAccurate }, abort.signal);
      if (active.current) { setProfile((current) => current ? { ...current, verification_status: 'pending', review_reason: null } : null); clearPrivate(); }
    } catch (error) {
      if (active.current) { setUncertain(error instanceof SubmissionError ? error.uncertain : true); setNotice(error instanceof SubmissionError ? error.message : 'Submission could not be confirmed. Refresh your status before trying again.'); }
    } finally { clearTimeout(timeout); controller.current = null; pending.current = false; if (active.current) setBusy(false); }
  }
  const tileProps = { disabled: busy, onAdd: setSourceKind, onPreview: setPreviewKind, onRemove: setPhoto };
  if (loading || loadFailed || !profile) return <Screen title="Student verification" onBack={back} footer={loading ? undefined :
    <Button label={loadFailed ? 'Try again' : 'Complete student profile'} disabled={busy} onPress={() => loadFailed ? void refresh() : router.dismissTo('/verification/profile')} />}>
    {loading ? <ActivityIndicator accessibilityLabel="Loading verification status" color={colors.brand} /> : <InfoBanner title={loadFailed ? 'Status unavailable' : 'Complete your profile first'}>
      {loadFailed ? 'Verification status could not be loaded. Please try again.' : 'Save your student profile before adding private details and documents.'}
    </InfoBanner>}
  </Screen>;
  if (statusView) return <Screen testID="screen-verification-status" title={status === 'pending' ? 'Review in progress' : status === 'verified' ? 'Student verification' : 'Account access restricted'}
    subtitle={status === 'pending' ? 'Your student application is submitted' : undefined} onBack={back} footer={<>
      <Button label="Back to home" disabled={busy} onPress={() => router.dismissTo('/home')} />
      <Button label={busy ? 'Checking…' : 'Refresh status'} kind="secondary" disabled={busy} onPress={() => void refresh()} />
    </>}>
    <AppText variant="title">{status === 'pending' ? 'You’re one review away.' : renewal ? 'Time to renew your student access.' : status === 'verified' ? 'Your student profile is verified.' : 'Contact your university reviewer.'}</AppText>
    <InfoBanner title={status === 'pending' ? 'Your university reviews each application' : renewal ? 'Renewal needed' : status === 'verified' ? 'Student verification recorded' : 'Review required'}>
      {status === 'pending' ? 'There’s nothing else to do right now. You can return home and check your request here later.' : renewal ? 'Ask your university reviewer to renew your student access. Your home page is still available.' : status === 'verified' ? 'Your university has approved your student profile. You can return to your home page.' : 'Your university support team can help you understand the next step.'}
    </InfoBanner>
    {status === 'pending' && <FormCard><AppText variant="label">Identity & address</AppText><AppText tone="muted">Submitted for review</AppText><AppText variant="label">Student enrollment</AppText><AppText tone="muted">Awaiting reviewer decision</AppText></FormCard>}
    <Button label="Verification support" kind="secondary" disabled={busy} onPress={() => router.push('/account-support')} />
    {!!notice && <AppText accessibilityRole="alert" tone="brandDark">{notice}</AppText>}
  </Screen>;
  return <>
    <Screen key={`step-${step}`} testID="screen-private-verification" title={titles[step] ?? titles[0]} progress={{ label: 'Student verification', current: step + 2, total: 5 }} onBack={back} footer={
      <Button label={busy ? 'Please wait…' : step === 3 ? 'Agree & submit for review' : 'Continue'} disabled={busy || (step === 3 && (!consentAccepted || !detailsAccurate || uncertain))} onPress={() => step === 3 ? void submit() : next()} />
    }>
      {profile.verification_status === 'rejected' && step === 0 && <InfoBanner title="Update your submission">{profile.review_reason || 'Check your details and add new evidence before resubmitting.'}</InfoBanner>}
      {step === 0 && <>
        <InfoBanner title="Only authorized reviewers can access this">Your CNIC, phone and home address never appear on your public profile.</InfoBanner>
        <Field surface label="CNIC number" placeholder="XXXXX-XXXXXXX-X" value={draft.cnic} onChangeText={(v) => update('cnic', v)} keyboardType="number-pad" autoComplete="off" autoCorrect={false} secureTextEntry maxLength={15} editable={!busy} error={attempted ? errors.cnic : undefined} />
        <Field surface label="Mobile number" placeholder="03XX XXXXXXX" value={draft.phone} onChangeText={(v) => update('phone', v)} keyboardType="phone-pad" autoComplete="off" maxLength={18} editable={!busy} error={attempted ? errors.phone : undefined} />
        <Field surface label="House / flat" value={draft.house} onChangeText={(v) => update('house', v)} autoComplete="off" maxLength={80} editable={!busy} error={attempted ? errors.house : undefined} />
        <Field surface label="Street" value={draft.street} onChangeText={(v) => update('street', v)} autoComplete="off" maxLength={90} editable={!busy} error={attempted ? errors.street : undefined} />
        <Field surface label="Area" value={draft.area} onChangeText={(v) => update('area', v)} autoComplete="off" maxLength={100} editable={!busy} error={attempted ? errors.area : undefined} />
        <Field surface label="City" value={draft.city} onChangeText={(v) => update('city', v)} autoComplete="off" maxLength={100} editable={!busy} error={attempted ? errors.city : undefined} />
        <Field surface label="Postal code · optional" value={draft.postalCode} onChangeText={(v) => update('postalCode', v)} autoComplete="off" maxLength={20} editable={!busy} error={attempted ? errors.postalCode : undefined} />
      </>}
      {step === 1 && <>
        <EvidenceTile {...tileProps} kind="cnic_front" photo={photos.cnic_front} />
        <EvidenceTile {...tileProps} kind="cnic_back" photo={photos.cnic_back} />
        <EvidenceTile {...tileProps} kind="student_card_front" photo={photos.student_card_front} />
        <Checkbox label="My student card has a reverse side" checked={hasBack} disabled={busy} onChange={(value) => { setHasBack(value); if (!value) setPhoto('student_card_back'); }} />
        {hasBack && <EvidenceTile {...tileProps} kind="student_card_back" photo={photos.student_card_back} />}
        <InfoBanner title="Readable images help your review">Photos are compressed below 500 KB. Check that all corners and text remain visible and readable.</InfoBanner>
      </>}
      {step === 2 && <>
        <Checkbox label="I currently live at my declared address." checked={addressConfirmed} disabled={busy} onChange={setAddressConfirmed} />
        <EvidenceTile {...tileProps} kind="address_proof" photo={photos.address_proof} />
        <Button label="No bill in your name?" kind="secondary" onPress={() => setShowAlternative((value) => !value)} />
        {showAlternative && <AppText>A signed university-authorized address confirmation can be uploaded as supporting evidence. Ask your reviewer for the accepted format.</AppText>}
        <InfoBanner title="Your home stays private">Choose public pickup points for rides. Your residential address is never shared with other students.</InfoBanner>
      </>}
      {step === 3 && <>
        <ReviewLinkCard label="Edit private details" title="Profile & identity" detail={`${profile.full_name} · ${profile.student_no}`} kind="identity" disabled={busy} onPress={() => setStep(0)} />
        <ReviewLinkCard label="Review document photos" title="Required evidence" detail={`${requiredEvidence(hasBack).filter((kind) => photos[kind]).length} photos ready for private review`} kind="evidence" disabled={busy} onPress={() => setStep(1)} />
        <Checkbox label="I confirm my details are accurate." checked={detailsAccurate} disabled={busy} onChange={setDetailsAccurate} />
        <Checkbox label="I consent to authorized university review of my identity, enrollment and address evidence for access to SathChalo." checked={consentAccepted} disabled={busy} onChange={setConsentAccepted} />
        <AppText tone="muted">Private calling uses third-party media processing. Calls are not recorded. Access and decisions are audited.</AppText>
        <InfoBanner title="Manual review is required">Your university checks enrollment and evidence. There is no automatic approval.</InfoBanner>
      </>}
      {busy && <ActivityIndicator accessibilityLabel="Processing verification" color={colors.brand} />}
      {!!notice && <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" tone="red">{notice}</AppText>}
      {uncertain && <Button label="Refresh status" kind="secondary" disabled={busy} onPress={() => void refresh()} />}
    </Screen>
    <PhotoSourceDialog kind={sourceKind} onClose={() => setSourceKind(null)} onChoose={(source) => void pick(source)} />
    <PhotoPreviewDialog kind={previewKind} photo={previewKind ? photos[previewKind] : undefined} onClose={() => setPreviewKind(null)} onReplace={() => { setSourceKind(previewKind); setPreviewKind(null); }} />
  </>;
}
