import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { uuid } from 'expo';
import Star from 'lucide-react-native/icons/star';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { getFeedback, submitFeedback, FeedbackError, reportCategories, type Feedback, type FeedbackAction, type Category } from './feedbackRepository';
export function FeedbackScreen() {
  const { client, account, ready } = useAuth(), params = useLocalSearchParams<{ booking: string }>();
  if (!ready) return <Screen title="Trip feedback"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!client || !account) return <Redirect href="/sign-in" />;
  return <FeedbackContent key={account.id + params.booking} client={client} who={account.id} booking={params.booking} />;
}
function FeedbackContent({ client, who, booking }: { client: NonNullable<ReturnType<typeof useAuth>['client']>; who: string; booking: string }) {
  const { colors } = useTheme(), router = useRouter();
  const [data, setData] = useState<Feedback | null>(null), [mode, setMode] = useState<'rating' | 'report' | null>(null);
  const [score, setScore] = useState(0), [comment, setComment] = useState(''), [category, setCategory] = useState<Category>('unsafe_driving'), [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [pending, setPending] = useState<FeedbackAction | null>(null);
  const generation = useRef(0), active = useRef(false), controller = useRef<AbortController | null>(null), writing = useRef(false), operation = useRef<FeedbackAction | null>(null);
  const load = useCallback(async () => {
    if (!active.current || writing.current) return;
    const version = generation.current, abort = new AbortController(); controller.current?.abort(); controller.current = abort; setBusy(true);
    const timer = setTimeout(() => abort.abort(), 10000);
    try { const result = await getFeedback(client, who, booking, abort.signal); if (active.current && generation.current === version && !abort.signal.aborted) {
      setData(result); const op = operation.current;
      const recorded = op?.kind === 'rating' ? result.rating : result.report;
      if (op && recorded) { operation.current = null; setPending(null); setMode(null); setNotice(recorded.operationId === op.operationId ? 'Your feedback is recorded.' : 'Feedback has already been recorded for this trip.'); }
    } } catch (e) { if (active.current && generation.current === version) { setData(null); setNotice(e instanceof FeedbackError ? e.message : 'Feedback is temporarily unavailable.'); } }
    finally { clearTimeout(timer); if (active.current && generation.current === version) setBusy(false); }
  }, [client, who, booking]);
  useFocusEffect(useCallback(() => {
    const show = () => { active.current = true; generation.current++; void load(); };
    const hide = () => { active.current = false; generation.current++; controller.current?.abort(); setData(null); setComment(''); setDetails(''); setBusy(false);
      if (operation.current) setPending(operation.current); };
    show(); const listener = AppState.addEventListener('change', next => next === 'active' ? show() : hide());
    const visibility = () => document.visibilityState === 'visible' ? show() : hide();
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => { hide(); listener.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility); };
  }, [load]));
  async function send(existing?: FeedbackAction) {
    if (!active.current || writing.current || !data) return;
    const op: FeedbackAction = existing ?? (mode === 'rating' ? { kind: 'rating', operationId: uuid.v4(), score, comment } : { kind: 'report', operationId: uuid.v4(), category, details });
    writing.current = true; operation.current = op; setBusy(true); setNotice(''); setPending(op);
    const version = generation.current, abort = new AbortController(); controller.current = abort; const timer = setTimeout(() => abort.abort(), 12000);
    try { const result = await submitFeedback(client, who, booking, op, abort.signal);
      if (active.current && generation.current === version && !abort.signal.aborted) { setData(result); setPending(null); operation.current = null; setMode(null); setComment(''); setDetails(''); setNotice('Your feedback is recorded.'); }
    } catch (e) { if (active.current && generation.current === version) {
      setNotice(e instanceof FeedbackError ? e.message : 'Check the latest status before retrying.');
      if (e instanceof FeedbackError && !e.uncertain) { operation.current = null; setPending(null); setData(null); setMode(null); }
    } } finally { clearTimeout(timer); writing.current = false; if (active.current && generation.current === version) setBusy(false); }
  }
  return <Screen title="Trip feedback" testID="screen-feedback" onBack={() => router.back()}>
    {!data && busy && <ActivityIndicator accessibilityLabel="Loading trip feedback" color={colors.brand} />}
    {!!notice && <AppText accessibilityRole="alert">{notice}</AppText>}
    {pending && <FormCard><AppText variant="label">Confirm the latest result</AppText><Button label="Check feedback status" disabled={busy} onPress={() => void load()} />
      {data && <Button label="Retry the same feedback" kind="secondary" disabled={busy} onPress={() => void send(pending)} />}</FormCard>}
    {!data && !busy && <Button label="Refresh feedback" kind="secondary" onPress={() => void load()} />}
    {data && <>
      <AppText variant="heading">{data.displayName}</AppText>
      {!mode && <>
        {data.rating ? <FormCard><AppText variant="label">Your rating · {data.rating.score}/5</AppText>{!!data.rating.comment && <AppText>{data.rating.comment}</AppText>}</FormCard>
          : data.canRate ? <Button label="Rate this trip" disabled={!!pending || busy} onPress={() => setMode('rating')} /> : <AppText tone="muted">Ratings open after an eligible completed trip.</AppText>}
        {data.report ? <FormCard><AppText variant="label">Report {data.report.status === 'open' ? 'submitted' : data.report.status}</AppText><AppText>{reportCategories[data.report.category]}</AppText>
          <AppText>{data.report.decision ?? 'Your university will review your report privately.'}</AppText></FormCard>
          : data.canReport && <Button label="Report a concern" kind="secondary" disabled={!!pending || busy} onPress={() => setMode('report')} />}
      </>}
      {mode === 'rating' && <FormCard><AppText variant="label">How was your shared trip?</AppText>
        <View style={styles.stars}>{[1, 2, 3, 4, 5].map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value} ${value === 1 ? 'star' : 'stars'}`} accessibilityState={{ selected: score === value }} disabled={busy || !!pending} onPress={() => setScore(value)} style={styles.star}><Star size={28} color={colors.brandDark} fill={value <= score ? colors.brandDark : 'transparent'} aria-hidden /></Pressable>)}</View>
        <Field surface label="Comment (optional)" value={comment} onChangeText={setComment} maxLength={500} editable={!busy && !pending} />
        <Button label="Submit rating" disabled={busy || !!pending || !score} onPress={() => void send()} />
      </FormCard>}
      {mode === 'report' && <FormCard><AppText variant="label">What happened?</AppText>
        {Object.entries(reportCategories).map(([key, label]) => <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: category === key }} accessibilityLabel={label} disabled={busy || !!pending} onPress={() => setCategory(key as Category)} style={[styles.option, { borderColor: category === key ? colors.brand : colors.line, backgroundColor: category === key ? colors.tint : colors.surface }]}><AppText>{label}</AppText></Pressable>)}
        <Field surface label="Describe your concern" value={details} onChangeText={setDetails} maxLength={1000} multiline style={styles.details} editable={!busy && !pending} />
        <AppText tone="muted">Only authorized university reviewers can view your report. For immediate danger, seek local emergency help.</AppText>
        <Button label="Submit private report" disabled={busy || !!pending || details.trim().length < 10} onPress={() => void send()} />
      </FormCard>}
      {mode && !pending && <Button label="Cancel" kind="secondary" disabled={busy} onPress={() => { setMode(null); setComment(''); setDetails(''); }} />}
    </>}
  </Screen>;
}
const styles = StyleSheet.create({ stars: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -6 }, star: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }, details: { minHeight: 112, textAlignVertical: 'top', paddingVertical: 12 },
  option: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1 } });
