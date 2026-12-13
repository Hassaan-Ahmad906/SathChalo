import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import Phone from 'lucide-react-native/icons/phone';
import Video from 'lucide-react-native/icons/video';
import type { SupabaseClient } from '@supabase/supabase-js';
import { IconButton } from '@/components/IconButton';
import { callSetup } from './callRepository';
import { useCalls } from './CallProvider';

export function CallActions({ client, who, booking, canSend }: { client: SupabaseClient; who: string; booking: string; canSend: boolean }) {
  const [enabled, setEnabled] = useState<{ key: string; value: boolean } | null>(null), calls = useCalls();
  const key = who + ':' + booking;
  useEffect(() => {
    if (!canSend) return;
    let stopped = false, reading = false, controller: AbortController | null = null;
    let scheduled: ReturnType<typeof setTimeout> | undefined;
    const refresh = async () => {
      clearTimeout(scheduled);
      if (stopped || reading || AppState.currentState !== 'active') return;
      reading = true; const request = new AbortController(); controller = request;
      const timeout = setTimeout(() => request.abort(), 10000); let checked = false;
      try {
        const value = await callSetup(client, who, booking, request.signal);
        if (!stopped && !request.signal.aborted) { setEnabled({ key, value }); checked = true; }
      } catch { if (!stopped) setEnabled(null); }
      finally {
        clearTimeout(timeout); reading = false;
        // Retry only availability reads. An invitation always needs a tap and
        // independent server authorization; background screens make no polls.
        if (!stopped && AppState.currentState === 'active') scheduled = setTimeout(() => { void refresh(); }, checked ? 60000 : 5000);
      }
    };
    void refresh();
    const state = AppState.addEventListener('change', next => {
      if (next === 'active') void refresh();
      else { clearTimeout(scheduled); controller?.abort(); setEnabled(null); }
    });
    return () => { stopped = true; clearTimeout(scheduled); controller?.abort(); state.remove(); };
  }, [client, who, booking, canSend, key]);
  if (!canSend || enabled?.key !== key || !enabled.value) return null;
  return <View style={{ flexDirection: 'row' }}>
    <IconButton icon={Phone} label={calls.busy ? 'Return to current call' : 'Start voice call'} onPress={() => calls.start(booking, 'voice')} />
    {!calls.busy && <IconButton icon={Video} label="Start video call" onPress={() => calls.start(booking, 'video')} />}
  </View>;
}
