import { useEffect, useState } from 'react';
import { View } from 'react-native';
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
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 10000);
    void callSetup(client, who, booking, controller.signal).then(value => { if (!controller.signal.aborted) setEnabled({ key, value }); }).catch(() => {});
    return () => { controller.abort(); clearTimeout(timer); };
  }, [client, who, booking, canSend, key]);
  if (!canSend || enabled?.key !== key || !enabled.value) return null;
  return <View style={{ flexDirection: 'row' }}>
    <IconButton icon={Phone} label={calls.busy ? 'Return to current call' : 'Start voice call'} onPress={() => calls.start(booking, 'voice')} />
    {!calls.busy && <IconButton icon={Video} label="Start video call" onPress={() => calls.start(booking, 'video')} />}
  </View>;
}
