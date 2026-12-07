import { PermissionsAndroid, Platform } from 'react-native';
import { AudioSession, AndroidAudioTypePresets } from '@livekit/react-native';
import { initializeNativeMedia } from './nativeMedia';

export async function prepareMedia(video: boolean, signal?: AbortSignal) {
  if (signal?.aborted) throw new Error('aborted');
  if (!await initializeNativeMedia()) throw new Error('runtime');
  if (signal?.aborted) throw new Error('aborted');
  if (Platform.OS === 'android') {
    if (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO) !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('microphone');
    if (signal?.aborted) throw new Error('aborted');
    if (video && await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA) !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('camera');
  }
}
export async function startAudio(speaker: boolean) {
  await AudioSession.configureAudio({ android: { audioTypeOptions: AndroidAudioTypePresets.communication,
    preferredOutputList: speaker ? ['headset', 'bluetooth', 'speaker', 'earpiece'] : ['headset', 'bluetooth', 'earpiece', 'speaker'] } });
  await AudioSession.startAudioSession();
}
export async function stopAudio() { await AudioSession.stopAudioSession(); }
export async function selectSpeaker(speaker: boolean): Promise<boolean> {
  const outputs = await AudioSession.getAudioOutputs(), target = speaker ? 'speaker' : 'earpiece';
  if (!outputs.includes(target)) return false;
  await AudioSession.selectAudioOutput(target); return true;
}
