import { Platform } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readPublicSupabaseConfig } from '@/lib/supabase/config';
import { placeLabel, reversePublicPlace, searchPublicPlaces, validPublicPoint, type PublicPlace, type PublicPoint } from './mapConfig';
import { requestRoadRoute, type RoadRoute, type RoutingMode } from './roadRouting';
export class MapServiceError extends Error {}
async function service(client: SupabaseClient, who: string, input: Record<string, unknown>, signal: AbortSignal): Promise<unknown> {
  const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY), session = await client.auth.getSession();
  if (!config || signal.aborted || session.error || session.data.session?.user.id !== who) throw new MapServiceError('Sign in again to use this map.');
  try {
    const response = await fetch(config.url + '/functions/v1/map-services', { method: 'POST', signal, redirect: 'error', headers: { apikey: config.publishableKey, Authorization: 'Bearer ' + session.data.session.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    if (!response.ok || Number(response.headers.get('content-length') ?? 0) > 1500000) throw new Error();
    const raw = await response.text(); if (raw.length > 1500000 || signal.aborted) throw new Error();
    return JSON.parse(raw) as unknown;
  } catch { throw new MapServiceError('Map search and directions are temporarily unavailable. Try again shortly.'); }
}
function places(value: unknown): PublicPlace[] {
  if (!Array.isArray(value) || value.length > 5) throw new MapServiceError('Places are unavailable.');
  return value.map(p => {
    const label = (p as Partial<PublicPlace> | null)?.label;
    if (!validPublicPoint(p) || typeof label !== 'string' || !label.trim() || label.length > 240 || /[\x00-\x1f]/.test(label)) throw new MapServiceError('Places are unavailable.');
    return { latitude: p.latitude, longitude: p.longitude, label: placeLabel(label) };
  });
}
export async function findPlaces(client: SupabaseClient, who: string, query: string, signal: AbortSignal): Promise<PublicPlace[]> {
  if (query.trim().length < 3 || query.length > 120 || /[\x00-\x1f]/.test(query)) return [];
  const key = process.env.EXPO_PUBLIC_MAPTILER_API_KEY;
  if (Platform.OS === 'android' && key) return (await searchPublicPlaces(query, key, signal)).map(p => ({ ...p, label: placeLabel(p.label) }));
  return places(await service(client, who, { action: 'search', query: query.trim() }, signal));
}
export async function namePlace(client: SupabaseClient, who: string, point: PublicPoint, signal: AbortSignal): Promise<PublicPlace | null> {
  if (!validPublicPoint(point)) throw new MapServiceError('Choose a place on the map.');
  const key = process.env.EXPO_PUBLIC_MAPTILER_API_KEY;
  if (Platform.OS === 'android' && key) return reversePublicPlace(point, key, signal);
  const result = places(await service(client, who, { action: 'reverse', point }, signal));
  return result[0] ? { ...point, label: result[0].label } : null;
}
export async function findRoadRoute(client: SupabaseClient, who: string, points: PublicPoint[], mode: RoutingMode, signal: AbortSignal): Promise<RoadRoute> {
  const key = Platform.OS === 'web' ? process.env.EXPO_PUBLIC_MAPTILER_WEB_API_KEY : process.env.EXPO_PUBLIC_MAPTILER_API_KEY;
  if (key) {
    const session = await client.auth.getSession(); if (session.error || session.data.session?.user.id !== who || signal.aborted) throw new MapServiceError('Sign in again to use this map.');
    const budget = await client.rpc('reserve_map_route').abortSignal(signal); if (budget.error || budget.data !== true) throw new MapServiceError('Directions are temporarily unavailable.');
    return { ...await requestRoadRoute(points, mode, key, signal, Platform.OS !== 'web'), provider: 'maptiler' };
  }
  const r = await service(client, who, { action: 'route', points, mode }, signal) as RoadRoute;
  if (!r || r.mode !== mode || r.provider !== 'openrouteservice' || !Array.isArray(r.points) || r.points.length < 2 || r.points.length > 15000 || r.points.some(p => !validPublicPoint(p)) || typeof r.distanceKm !== 'number' || !Number.isFinite(r.distanceKm) || r.distanceKm <= 0 || r.distanceKm > 3000 || typeof r.durationSeconds !== 'number' || !Number.isFinite(r.durationSeconds) || r.durationSeconds <= 0 || r.durationSeconds > 604800) throw new MapServiceError('Directions are unavailable.');
  return { points: r.points.map(p => ({ latitude: p.latitude, longitude: p.longitude })), distanceKm: r.distanceKm, durationSeconds: r.durationSeconds, mode, provider: 'openrouteservice' };
}
