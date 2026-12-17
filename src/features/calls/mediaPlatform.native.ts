import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { AudioSession, AndroidAudioTypePresets } from '@livekit/react-native';
import { initializeNativeMedia } from './nativeMedia';

const permissionSetups = new Map<symbol, AbortSignal | undefined>();
// Only initial OS permission requests qualify. No room or capture exists yet.
// An aborted setup must never exempt a later, unrelated background event.
export const isMediaPermissionPending = () => [...permissionSetups.values()].some(signal => !signal?.aborted);

function waitForForeground(signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(new Error('aborted'));
  if (AppState.currentState === 'active') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const finish = (error?: string) => {
      subscription.remove(); clearTimeout(timer); signal?.removeEventListener('abort', cancel);
      if (error) reject(new Error(error)); else resolve();
    };
    const cancel = () => finish('aborted');
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') finish(); });
    // Android can resolve permission before reporting the app active again.
    // Leaving the app instead must fail closed rather than start capture later.
    const timer = setTimeout(() => finish('background'), 2000);
    signal?.addEventListener('abort', cancel, { once: true });
    if (signal?.aborted) cancel(); else if (AppState.currentState === 'active') finish();
  });
}

export async function prepareMedia(video: boolean, signal?: AbortSignal) {
  if (signal?.aborted) throw new Error('aborted');
  if (!await initializeNativeMedia()) throw new Error('runtime');
  if (signal?.aborted) throw new Error('aborted');
  if (Platform.OS === 'android') {
    if (AppState.currentState !== 'active') throw new Error('background');
    const setup = Symbol(); permissionSetups.set(setup, signal);
    try {
      const microphone = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      await waitForForeground(signal);
      if (microphone !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('microphone');
      if (video) {
        const camera = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
        await waitForForeground(signal);
        if (camera !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('camera');
      }
    } finally { permissionSetups.delete(setup); }
  }
}
export async function startAudio(speaker: boolean, signal?: AbortSignal) {
  if (signal?.aborted) throw new Error('aborted');
  await AudioSession.configureAudio({ android: { audioTypeOptions: AndroidAudioTypePresets.communication,
    preferredOutputList: speaker ? ['headset', 'bluetooth', 'speaker', 'earpiece'] : ['headset', 'bluetooth', 'earpiece', 'speaker'] } });
  if (signal?.aborted) throw new Error('aborted');
  await AudioSession.startAudioSession();
}
export async function stopAudio() { await AudioSession.stopAudioSession(); }
export async function selectSpeaker(speaker: boolean): Promise<boolean> {
  const outputs = await AudioSession.getAudioOutputs(), target = speaker ? 'speaker' : 'earpiece';
  if (!outputs.includes(target)) return false;
  await AudioSession.selectAudioOutput(target); return true;
}
