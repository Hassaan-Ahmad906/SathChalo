export type PublicPoint = { latitude: number; longitude: number };
export type PublicPlace = PublicPoint & { label: string };
export const MAP_USER_AGENT = 'SathChalo-Academic-Android/0.1';
// No account, token, billing, proxy or OSM community tile-server dependency.
export function freeMapStyle(dark = false): string {
  return `https://tiles.openfreemap.org/styles/${dark ? 'dark' : 'liberty'}`;
}
export function validPublicPoint(value: unknown): value is PublicPoint {
  if (!value || typeof value !== 'object') return false;
  const p = value as PublicPoint;
  return Number.isFinite(p.latitude) && p.latitude >= -90 && p.latitude <= 90 && Number.isFinite(p.longitude) && p.longitude >= -180 && p.longitude <= 180;
}
export function publicMapStyle(key: unknown): string | null {
  return typeof key === 'string' && /^[A-Za-z0-9_-]{8,120}$/.test(key) ? `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(key)}` : null;
}
// Debounced public-place searches only. No GPS/IP proximity, address autofill, background polling
// or automatic retries. Native-only caller supplies the restricted public key.
export function placeLabel(value: string): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, 120).trim();
}
export async function reversePublicPlace(point: PublicPoint, key: string, signal: AbortSignal): Promise<PublicPlace | null> {
  if (!validPublicPoint(point) || !publicMapStyle(key)) throw new Error('Choose a valid place on the map.');
  try {
    const url = new URL(`https://api.maptiler.com/geocoding/${point.longitude},${point.latitude}.json`);
    url.searchParams.set('key', key); url.searchParams.set('language', 'en');
    const response = await fetch(url.toString(), { signal, redirect: 'error', headers: { 'User-Agent': MAP_USER_AGENT } });
    if (!response.ok || Number(response.headers.get('content-length') ?? 0) > 500000) throw new Error();
    const raw = await response.text(); if (raw.length > 500000 || signal.aborted) throw new Error();
    const data = JSON.parse(raw) as { features?: { place_name?: unknown; text?: unknown }[] };
    if (!Array.isArray(data.features) || data.features.length > 20) throw new Error();
    const name = data.features.map(f => f?.place_name ?? f?.text).find(v => typeof v === 'string' && v.trim().length > 1 && v.length <= 240 && !/[\x00-\x1f]/.test(v));
    // Preserve the exact chosen pin, not the geocoder's nearby feature centre.
    return typeof name === 'string' ? { ...point, label: placeLabel(name) } : null;
  } catch { throw new Error('The place name could not be found. You can name this public meeting point.'); }
}
export async function searchPublicPlaces(query: string, key: string, signal: AbortSignal): Promise<PublicPlace[]> {
  if (!publicMapStyle(key) || query.trim().length < 2 || query.length > 120 || /[\x00-\x1f]/.test(query)) throw new Error('Enter a public landmark or city.');
  const url = new URL(`https://api.maptiler.com/geocoding/${encodeURIComponent(query.trim())}.json`);
  url.searchParams.set('key', key); url.searchParams.set('country', 'pk'); url.searchParams.set('limit', '5'); url.searchParams.set('language', 'en');
  try {
    const response = await fetch(url.toString(), { signal, headers: { 'User-Agent': MAP_USER_AGENT } });
    if (!response.ok || Number(response.headers.get('content-length') ?? 0) > 500000) throw new Error();
    const raw = await response.text(); if (raw.length > 500000) throw new Error();
    const data = JSON.parse(raw) as { features?: { geometry?: { type?: string; coordinates?: unknown[] }; place_name?: unknown; text?: unknown }[] };
    if (!Array.isArray(data.features) || data.features.length > 5) throw new Error();
    return data.features.flatMap(f => {
      const coords = f?.geometry?.coordinates, label = f?.place_name ?? f?.text;
      const point = { longitude: coords?.[0], latitude: coords?.[1] };
      return f?.geometry?.type === 'Point' && validPublicPoint(point) && typeof label === 'string' && label.trim() && label.length <= 240 && !/[\x00-\x1f]/.test(label)
        ? [{ latitude: point.latitude, longitude: point.longitude, label }] : [];
    });
  } catch { throw new Error('Places are unavailable. You can still choose a public pin or keep the landmark name.'); }
}
