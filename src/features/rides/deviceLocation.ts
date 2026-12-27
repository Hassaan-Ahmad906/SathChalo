import type { LocationSample } from './tripLocationRepository';
// Web fallback uses the browser's permission UI; no IP geolocation fallback.
export async function prepareDeviceLocation(): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) throw new Error('Location is unavailable on this device.');
}
export async function watchDeviceLocation(onSample: (sample: LocationSample) => void, onError: () => void): Promise<() => void> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) throw new Error('Location is unavailable on this device.');
  const watch = navigator.geolocation.watchPosition(p => onSample({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, sampledAt: p.timestamp }), onError, { enableHighAccuracy: false, maximumAge: 0, timeout: 20000 });
  return () => navigator.geolocation.clearWatch(watch);
}
