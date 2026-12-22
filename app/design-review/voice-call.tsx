import { useState } from 'react';
import { Redirect, useRouter } from 'expo-router';

import { VoiceCallView } from '@/features/communication/VoiceCallView';

export default function VoiceCallReview() {
  const router = useRouter();
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  if (!__DEV__) return <Redirect href="/" />;
  return <VoiceCallView
    callerName="Saad K."
    initials="SK"
    status={muted ? 'Microphone off · preview' : speaker ? 'Speaker on · preview' : 'Voice call layout preview'}
    tripLabel={'Public pickup → University campus'}
    muted={muted}
    speaker={speaker}
    onToggleMute={() => setMuted((value) => !value)}
    onToggleSpeaker={() => setSpeaker((value) => !value)}
    onEnd={() => router.replace('/')}
    preview
  />;
}
