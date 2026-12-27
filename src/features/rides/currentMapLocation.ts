import { usableMapPosition, type MapPosition } from './mapLocation';
export async function currentMapLocation(ask: boolean, signal: AbortSignal): Promise<MapPosition | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation || signal.aborted) return null;
  if (!ask) { try { if ((await navigator.permissions.query({ name: 'geolocation' })).state !== 'granted') return null; } catch { return null; } }
  return new Promise(resolve => {
    let done = false;
    const finish = (p: MapPosition | null) => { if (done) return; done = true; clearTimeout(timer); signal.removeEventListener('abort', stop); resolve(signal.aborted ? null : p); };
    const stop = () => finish(null), timer = setTimeout(() => finish(null), 10000);
    signal.addEventListener('abort', stop, { once: true });
    navigator.geolocation.getCurrentPosition(p => { const v = { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy, sampledAt: p.timestamp }; finish(usableMapPosition(v) ? v : null); }, () => finish(null), { enableHighAccuracy: false, maximumAge: 60000, timeout: 9000 });
  });
}
