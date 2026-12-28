import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Sparkles from 'lucide-react-native/icons/sparkles';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { SupabaseClient } from '@supabase/supabase-js';
import { DetailSheet } from '@/components/DetailSheet';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { useTheme } from '@/theme/ThemeProvider';
import { listTrips } from './rideRepository';
import { recentCommute, type RecentCommute as Suggestion } from './commuteInsights';
export function RecentCommute({ client, who, onUse }: { client: SupabaseClient; who: string; onUse: (value: Suggestion) => void }) {
  const { colors } = useTheme(), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [read, setRead] = useState(false), [suggestion, setSuggestion] = useState<Suggestion | null>(null), [notice, setNotice] = useState('');
  const abort = useRef<AbortController | null>(null);
  const clear = useCallback(() => { abort.current?.abort(); abort.current = null; setOpen(false); setSuggestion(null); setRead(false); setBusy(false); setNotice(''); }, []);
  useFocusEffect(useCallback(() => clear, [clear]));
  useEffect(() => { const sub = AppState.addEventListener('change', v => { if (v !== 'active') clear(); }); return () => sub.remove(); }, [clear]);
  async function analyze() {
    if (abort.current) return; const c = new AbortController(); abort.current = c; setBusy(true); setNotice(''); const timer = setTimeout(() => c.abort(), 10000);
    try { const trips = await listTrips(client, who, true, c.signal); if (c.signal.aborted || abort.current !== c) return; setSuggestion(recentCommute(trips)); setRead(true); }
    catch { if (abort.current === c) setNotice('Your recent trips could not be checked. Regular search is ready.'); }
    finally { clearTimeout(timer); if (abort.current === c) { abort.current = null; setBusy(false); } }
  }
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Smart commute assistant" onPress={() => setOpen(true)} style={({ pressed }) => [styles.card, { backgroundColor: colors.tint, opacity: pressed ? 0.8 : 1 }]}>
      <Sparkles size={22} color={colors.brandDark} aria-hidden /><View style={styles.fill}><AppText variant="label" tone="brandDark">Smart commute</AppText><AppText variant="caption" tone="muted">A shortcut from your recent trips</AppText></View><ChevronRight size={20} color={colors.brandDark} aria-hidden />
    </Pressable>
    <DetailSheet open={open} title="Smart commute" close={clear}>
      <View style={styles.row}><Sparkles size={24} color={colors.brandDark} aria-hidden /><AppText variant="heading">Your routine, explained</AppText></View>
      {!read && <><AppText tone="muted">Use your completed trips from the last 90 days to suggest a route and half-hour window. This choice lasts only here; no history is sent to an AI service.</AppText><Button label="Analyze my completed trips" disabled={busy} onPress={() => void analyze()} /></>}
      {busy && <ActivityIndicator accessibilityLabel="Checking your completed trips" color={colors.brand} />}
      {read && !suggestion && <AppText tone="muted">No repeated commute yet. Find a ride using the search below.</AppText>}
      {suggestion && <FormCard><AppText variant="heading">{suggestion.origin} → {suggestion.destination}</AppText><AppText variant="label" tone="brandDark">Usually around {suggestion.time}</AppText><AppText variant="caption" tone="muted">Based on {suggestion.count} completed trips. You can edit everything before searching.</AppText><Button label="Use this commute" onPress={() => { onUse(suggestion); clear(); }} /></FormCard>}
      {!!notice && <AppText accessibilityRole="alert" tone="red">{notice}</AppText>}
      <Button label="Keep ordinary search" kind="ghost" onPress={clear} />
    </DetailSheet>
  </>;
}
const styles = StyleSheet.create({ card: { minHeight: 68, borderRadius: 18, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, fill: { flex: 1, minWidth: 0, gap: 3 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 } });
