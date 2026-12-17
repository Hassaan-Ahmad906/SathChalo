import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { workspace, WorkspaceError, type ReviewerContact } from './workspaceRepository';

export function ReviewerSupportScreen() {
  const { account, client } = useAuth(), router = useRouter(), { colors } = useTheme();
  const [items, setItems] = useState<ReviewerContact[]>([]), [draft, setDraft] = useState<ReviewerContact | null>(null);
  const [busy, setBusy] = useState(false), [loading, setLoading] = useState(true), [notice, setNotice] = useState(''), [access, setAccess] = useState(false), [uncertain, setUncertain] = useState(false);
  const controller = useRef<AbortController | null>(null), active = useRef(false), pending = useRef(false);
  const load = useCallback(async () => {
    if (!client || !account || pending.current) return;
    const abort = new AbortController(); controller.current = abort;
    pending.current = true; setLoading(true); setNotice(''); setAccess(false);
    try {
      const r = await workspace(client, account.id, 'support', {}, abort.signal);
      if (active.current && !abort.signal.aborted) { setItems(r.data); setDraft(r.data[0] ?? null); setUncertain(false); }
    } catch (e) { if (active.current && !abort.signal.aborted) { setAccess(e instanceof WorkspaceError && e.access); setNotice(e instanceof Error ? e.message : 'Contacts could not be loaded.'); } }
    finally { if (controller.current === abort) { pending.current = false; if (active.current) setLoading(false); } }
  }, [client, account]);
  useFocusEffect(useCallback(() => {
    active.current = true;
    if (!account) { setLoading(false); setAccess(true); }
    else void load();
    return () => { active.current = false; controller.current?.abort(); pending.current = false; setItems([]); setDraft(null); };
  }, [load, account]));
  const disabled = busy || loading || access || uncertain;
  function update<K extends keyof ReviewerContact>(key: K, value: ReviewerContact[K]) { setDraft(d => d ? { ...d, [key]: value } : d); setNotice(''); }
  async function save() {
    if (!client || !account || !draft || pending.current || disabled) return;
    if (draft.name.trim().length < 2 || (draft.published && !draft.email.trim() && !draft.phone.trim())) { setNotice('Add an office name and a work email or phone.'); return; }
    pending.current = true; setBusy(true); setNotice('');
    const abort = new AbortController(); controller.current = abort;
    try {
      const args = { assignmentId: draft.assignmentId, name: draft.name, email: draft.email, phone: draft.phone, location: draft.location, hours: draft.hours, published: draft.published };
      await workspace(client, account.id, 'setSupport', args, abort.signal);
      if (active.current && !abort.signal.aborted) { setItems(rows => rows.map(row => row.assignmentId === draft.assignmentId ? draft : row)); setNotice(draft.published ? 'Your support contact is now visible to students at this campus.' : 'Your support contact is hidden.'); }
    } catch (e) { if (active.current && !abort.signal.aborted) { setUncertain(e instanceof WorkspaceError && e.uncertain); setAccess(e instanceof WorkspaceError && e.access); setNotice(e instanceof WorkspaceError && e.uncertain ? 'Could not confirm the change. Reload the contact before trying again.' : e instanceof Error ? e.message : 'Contact could not be saved.'); } }
    finally { if (controller.current === abort) { pending.current = false; if (active.current) setBusy(false); } }
  }
  return <Screen title="Reviewer contact" testID="screen-reviewer-support" onBack={() => router.dismissTo('/staff')}
    footer={<>{access ? <Button label="Confirm staff access" onPress={() => router.push('/staff')} /> : <>
      {draft && <Button label={busy ? 'Saving…' : 'Save contact'} disabled={disabled} onPress={() => void save()} />}
      <Button label="Reload contact" kind="secondary" disabled={busy || loading} onPress={() => void load()} />
    </>}</>}>
    {loading && <ActivityIndicator accessibilityLabel="Loading reviewer contact" color={colors.brand} />}
    {draft && <>
      {items.length > 1 ? <SelectionField label="Campus" value={draft.assignmentId} disabled={disabled} options={items.map(row => ({ id: row.assignmentId, label: row.universityName + ' · ' + row.campusName }))} onChange={value => setDraft(items.find(row => row.assignmentId === value) ?? null)} /> : <AppText tone="brandDark">{draft.universityName} · {draft.campusName}</AppText>}
      <FormCard>
        <Field label="Office / reviewer name" value={draft.name} onChangeText={v => update('name', v)} maxLength={120} editable={!disabled} />
        <Field label="Work email" value={draft.email} onChangeText={v => update('email', v)} maxLength={254} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} editable={!disabled} />
        <Field label="Work phone" value={draft.phone} onChangeText={v => update('phone', v)} maxLength={24} keyboardType="phone-pad" editable={!disabled} />
        <Field label="Office location" value={draft.location} onChangeText={v => update('location', v)} maxLength={180} editable={!disabled} />
        <Field label="Office hours" value={draft.hours} onChangeText={v => update('hours', v)} maxLength={120} editable={!disabled} />
      </FormCard>
      <Checkbox label="Publish these official work details to students at this campus" checked={draft.published} disabled={disabled} onChange={value => update('published', value)} />
    </>}
    {!!notice && <AppText accessibilityRole="alert" tone="brandDark">{notice}</AppText>}
  </Screen>;
}
