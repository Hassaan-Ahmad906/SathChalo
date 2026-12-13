import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, StyleSheet } from 'react-native';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { uuid } from 'expo';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { accountNotices, submitAppeal, NoticeError, type AccountNotice, type AppealDraft } from './accountNoticesRepository';
export function AccountNoticesScreen() {
  const { ready, client, account } = useAuth();
  if (!ready) return <Screen title="Account notices"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!client || !account) return <Redirect href="/sign-in" />;
  return <Notices key={account.id} client={client} who={account.id} />;
}
function Notices({ client, who }: { client: NonNullable<ReturnType<typeof useAuth>['client']>; who: string }) {
  const router = useRouter(), [items, setItems] = useState<AccountNotice[] | null>(null), [selected, setSelected] = useState(''), [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [pending, setPending] = useState<AppealDraft | null>(null);
  const active = useRef(false), generation = useRef(0), running = useRef(false), controller = useRef<AbortController | null>(null), operation = useRef<AppealDraft | null>(null);
  const refresh = useCallback(async () => {
    if (!active.current || running.current) return;
    const version = generation.current, abort = new AbortController(); controller.current = abort; setBusy(true);
    const timer = setTimeout(() => abort.abort(), 12000);
    try { const result = await accountNotices(client, who, abort.signal); if (active.current && version === generation.current && !abort.signal.aborted) {
      setItems(result); const op = operation.current, recorded = op && result.find(n => n.id === op.decisionId && n.appealStatus);
      if (recorded) { operation.current = null; setPending(null); setSelected(''); setDetails(''); setNotice(recorded.appealOperationId === op!.operationId ? 'Your appeal is recorded.' : 'An appeal is already recorded for this notice.'); }
    } } catch (e) { if (active.current && version === generation.current) { setItems(null); setNotice(e instanceof NoticeError ? e.message : 'Notices are temporarily unavailable.'); } }
    finally { clearTimeout(timer); if (active.current && version === generation.current) setBusy(false); }
  }, [client, who]);
  useFocusEffect(useCallback(() => {
    const show = () => { active.current = true; generation.current++; void refresh(); };
    const hide = () => { active.current = false; generation.current++; controller.current?.abort(); setItems(null); setDetails(''); setBusy(false); };
    show(); const listener = AppState.addEventListener('change', next => next === 'active' ? show() : hide());
    const visibility = () => document.visibilityState === 'visible' ? show() : hide();
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => { hide(); listener.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility); };
  }, [refresh]));
  async function send(existing?: AppealDraft) {
    if (!active.current || running.current) return;
    const op = existing ?? { decisionId: selected, operationId: uuid.v4(), details };
    running.current = true; operation.current = op; setPending(op); setBusy(true); setNotice('');
    const version = generation.current, abort = new AbortController(); controller.current = abort; const timer = setTimeout(() => abort.abort(), 12000);
    try { await submitAppeal(client, who, op, abort.signal); if (active.current && version === generation.current && !abort.signal.aborted) {
      operation.current = null; setPending(null); setSelected(''); setDetails(''); setItems(null); setNotice('Your appeal is recorded. Refresh to see its status.');
    } } catch (e) { if (active.current && version === generation.current) { setNotice(e instanceof NoticeError ? e.message : 'Check the latest status.'); if (e instanceof NoticeError && !e.uncertain) { operation.current = null; setPending(null); setItems(null); } } }
    finally { clearTimeout(timer); running.current = false; if (active.current && version === generation.current) setBusy(false); }
  }
  return <Screen title="Account notices" testID="screen-account-notices" onBack={() => router.dismissTo('/account')}>
    {busy && <ActivityIndicator accessibilityLabel="Loading notices" />}{!!notice && <AppText accessibilityRole="alert">{notice}</AppText>}
    {pending && <FormCard><AppText variant="label">Confirm your appeal</AppText><Button label="Check appeal status" disabled={busy} onPress={() => void refresh()} /><Button label="Retry same appeal" kind="secondary" disabled={busy} onPress={() => void send(pending)} /></FormCard>}
    {items?.length === 0 && <FormCard><AppText variant="heading">No account notices</AppText><AppText tone="muted">University notices and appeal updates will appear here.</AppText></FormCard>}
    {items?.map(n => <FormCard key={n.id}><AppText variant="heading">{n.action === 'suspend' ? 'Account restriction' : 'University notice'}</AppText><AppText tone="muted">{new Date(n.createdAt).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', year: 'numeric' })}</AppText><AppText>{n.reason}</AppText>
      {n.appealStatus ? <><AppText variant="label">Appeal {n.appealStatus === 'open' ? 'submitted' : n.appealStatus}</AppText>{!!n.appealDecision && <AppText>{n.appealDecision}</AppText>}</>
        : n.canAppeal && (selected === n.id ? <><Field surface label="Your appeal" value={details} onChangeText={setDetails} maxLength={1000} multiline style={styles.details} editable={!busy && !pending} />
          <Button label="Submit private appeal" disabled={busy || !!pending || details.trim().length < 10} onPress={() => void send()} /><Button label="Cancel" kind="ghost" disabled={busy || !!pending} onPress={() => { setSelected(''); setDetails(''); }} /></>
          : <Button label="Request a review" kind="secondary" disabled={busy || !!pending} onPress={() => { setSelected(n.id); setDetails(''); }} />)}
    </FormCard>)}
    <Button label="Refresh notices" kind="secondary" disabled={busy} onPress={() => void refresh()} />
  </Screen>;
}
const styles = StyleSheet.create({ details: { minHeight: 112, textAlignVertical: 'top', paddingVertical: 12 } });
