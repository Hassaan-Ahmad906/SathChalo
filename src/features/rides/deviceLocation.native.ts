import { AppState } from 'react-native';
import type { LocationSample } from './tripLocationRepository';
export async function prepareDeviceLocation(): Promise<void> {
  try {
    const location = await import('expo-location');
    const permission = await location.requestForegroundPermissionsAsync();
    if (!permission.granted) throw new Error();
    if (AppState.currentState !== 'active') await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => { listener.remove(); reject(new Error()); }, 2000);
      const listener = AppState.addEventListener('change', state => { if (state === 'active') { clearTimeout(timer); listener.remove(); resolve(); } });
    });
    if (!await location.hasServicesEnabledAsync()) throw new Error();
  } catch { throw new Error('Allow location access and turn on device location to share during this trip.'); }
}
export async function watchDeviceLocation(onSample: (sample: LocationSample) => void, onError: () => void): Promise<() => void> {
  const location = await import('expo-location');
  const sub = await location.watchPositionAsync({ accuracy: location.Accuracy.Balanced, timeInterval: 15000, distanceInterval: 0 }, p => onSample({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy ?? Infinity, sampledAt: p.timestamp }), onError);
  return () => sub.remove();
}
