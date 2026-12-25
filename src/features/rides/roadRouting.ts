import { MAP_USER_AGENT, publicMapStyle, validPublicPoint, type PublicPoint } from './mapConfig';
export type RoutingMode = 'fastest' | 'shortest';
export type RoutePlan = { origin: PublicPoint; destination: PublicPoint; mode: RoutingMode };
export type RoadRoute = { points: PublicPoint[]; distanceKm: number; durationSeconds: number; mode: RoutingMode; provider?: 'maptiler' | 'openrouteservice' };
export function validRoutePlan(value: unknown): value is RoutePlan {
  if (!value || typeof value !== 'object') return false;
  const r = value as RoutePlan;
  return validPublicPoint(r.origin) && validPublicPoint(r.destination) && ['fastest', 'shortest'].includes(r.mode)
    && (r.origin.latitude !== r.destination.latitude || r.origin.longitude !== r.destination.longitude);
}
export function parseRoadRoute(value: unknown, mode: RoutingMode): RoadRoute {
  const route = (value as { route?: { summary?: { totalLength?: unknown; totalTime?: unknown }; legs?: { geometry?: unknown }[] } } | null)?.route;
  const km = route?.summary?.totalLength, seconds = route?.summary?.totalTime;
  if (typeof km !== 'number' || !Number.isFinite(km) || km <= 0 || km > 3000 || typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0 || seconds > 604800
    || !Array.isArray(route?.legs) || route.legs.length < 1 || route.legs.length > 9) throw new Error('Road directions are unavailable. Your meeting points are still saved.');
  const points: PublicPoint[] = [];
  for (const leg of route.legs) {
    if (!Array.isArray(leg.geometry) || leg.geometry.length < 2 || leg.geometry.length > 15000) throw new Error('Road directions are unavailable.');
    for (const item of leg.geometry) {
      if (!Array.isArray(item) || item.length !== 2 || !validPublicPoint({ longitude: item[0], latitude: item[1] })) throw new Error('Road directions are unavailable.');
      points.push({ longitude: item[0] as number, latitude: item[1] as number });
      if (points.length > 15000) throw new Error('Road directions are unavailable.');
    }
  }
  return { points, distanceKm: km, durationSeconds: seconds, mode };
}
export async function requestRoadRoute(points: PublicPoint[], mode: RoutingMode, key: string, signal: AbortSignal, native: boolean): Promise<RoadRoute> {
  if (!publicMapStyle(key) || !['fastest', 'shortest'].includes(mode) || points.length < 2 || points.length > 10 || points.some(p => !validPublicPoint(p))) throw new Error('Choose a start and destination on the map.');
  // Start and first pickup often share a pin. Do not request zero-length legs.
  const stops = points.filter((p, i) => i === 0 || p.latitude !== points[i - 1]!.latitude || p.longitude !== points[i - 1]!.longitude);
  if (stops.length < 2) throw new Error('Choose two different route locations.');
  try {
    const response = await fetch('https://api.maptiler.com/routing/v1/directions?key=' + encodeURIComponent(key), {
      method: 'POST', redirect: 'error', signal, headers: { 'Content-Type': 'application/json', ...(native ? { 'User-Agent': MAP_USER_AGENT } : {}) },
      body: JSON.stringify({ profile: 'car', profileOptions: { mode }, locations: stops.map(p => ({ lon: p.longitude, lat: p.latitude })), response: { units: 'km', language: 'en', encodePoints: false, additionalData: { detailLevel: 'legs' } } }),
    });
    if (!response.ok || Number(response.headers.get('content-length') ?? 0) > 1500000) throw new Error();
    const raw = await response.text(); if (raw.length > 1500000 || signal.aborted) throw new Error();
    return parseRoadRoute(JSON.parse(raw), mode);
  } catch { throw new Error('Road directions are unavailable. Keep the meeting points and try again later.'); }
}
export function routeSummary(route: RoadRoute): string {
  return `${route.distanceKm.toFixed(1)} km · about ${Math.max(1, Math.round(route.durationSeconds / 60))} min`;
}
