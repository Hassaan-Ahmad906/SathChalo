import type { SupabaseClient } from '@supabase/supabase-js';
import { readPublicSupabaseConfig } from '@/lib/supabase/config';
import { isUuid } from './rideRepository';
import { validPublicPoint, type PublicPoint } from './mapConfig';
import type { RoadRoute, RoutingMode } from './roadRouting';
export type SharedTripRoute = { rideId: string; role: 'driver' | 'passenger'; revision: number; mode: RoutingMode; fastest: RoadRoute; shortest: RoadRoute | null; waypoints: PublicPoint[]; origin: string; destination: string; serverTime: string; expiresAt: string };
export class TripRouteError extends Error {}
const unavailable = () => new TripRouteError('The shared route is unavailable. Please try again.');
function road(value: unknown, mode: RoutingMode): RoadRoute {
  const r = value as RoadRoute;
  if (!r || r.provider !== 'openrouteservice' || r.mode !== mode || !Array.isArray(r.points) || r.points.length < 2 || r.points.length > 15000 || r.points.some(p => !validPublicPoint(p)) || !Number.isFinite(r.distanceKm) || r.distanceKm <= 0 || r.distanceKm > 3000 || !Number.isFinite(r.durationSeconds) || r.durationSeconds <= 0 || r.durationSeconds > 604800) throw unavailable();
  return { mode, provider: 'openrouteservice', distanceKm: r.distanceKm, durationSeconds: r.durationSeconds, points: r.points.map(p => ({ latitude: p.latitude, longitude: p.longitude })) };
}
export function parseSharedTripRoute(value: unknown, ride: string): SharedTripRoute {
  const r = value as SharedTripRoute, text = (v: unknown): v is string => typeof v === 'string' && v.trim().length >= 2 && v.length <= 120 && !/[\x00-\x1f]/.test(v);
  if (!r || r.rideId !== ride || !['driver', 'passenger'].includes(r.role) || !Number.isInteger(r.revision) || r.revision < 1 || r.revision > 100 || !['fastest', 'shortest'].includes(r.mode) || !Array.isArray(r.waypoints) || r.waypoints.length < 2 || r.waypoints.length > 10 || r.waypoints.some(p => !validPublicPoint(p)) || !text(r.origin) || !text(r.destination) || !Number.isFinite(Date.parse(r.serverTime)) || !Number.isFinite(Date.parse(r.expiresAt)) || Date.parse(r.expiresAt) <= Date.parse(r.serverTime) || Date.parse(r.expiresAt) > Date.parse(r.serverTime) + 21601000 || r.mode === 'shortest' && !r.shortest) throw unavailable();
  return { rideId: ride, role: r.role, revision: r.revision, mode: r.mode, fastest: road(r.fastest, 'fastest'), shortest: r.shortest === null ? null : road(r.shortest, 'shortest'), waypoints: r.waypoints.map(p => ({ latitude: p.latitude, longitude: p.longitude })), origin: r.origin, destination: r.destination, serverTime: r.serverTime, expiresAt: r.expiresAt };
}
async function session(client: SupabaseClient, who: string, ride: string, signal: AbortSignal) {
  const result = await client.auth.getSession();
  if (!isUuid(who) || !isUuid(ride) || result.error || result.data.session?.user.id !== who || signal.aborted) throw new TripRouteError('Sign in again to follow your trip.');
  return result.data.session;
}
async function rpc(client: SupabaseClient, who: string, ride: string, name: string, args: Record<string, unknown>, signal: AbortSignal) {
  await session(client, who, ride, signal);
  try { const result = await client.rpc(name, args).abortSignal(signal); if (result.error || signal.aborted) throw new TripRouteError(result.error?.code === '42501' ? 'This trip is no longer available to your account.' : result.error?.code === '40001' ? 'The driver route changed. Please refresh.' : 'The shared route could not be confirmed. Please refresh.'); return result.data as unknown; }
  catch (error) { throw error instanceof TripRouteError ? error : unavailable(); }
}
export async function readSharedTripRoute(client: SupabaseClient, who: string, ride: string, signal: AbortSignal): Promise<SharedTripRoute | null> {
  const data = await rpc(client, who, ride, 'get_trip_route', { p_ride_id: ride }, signal); return data === null ? null : parseSharedTripRoute(data, ride);
}
export async function selectSharedTripRoute(client: SupabaseClient, who: string, ride: string, revision: number, mode: RoutingMode, signal: AbortSignal) {
  if (!Number.isInteger(revision) || revision < 1 || revision > 100 || !['fastest', 'shortest'].includes(mode)) throw unavailable();
  return parseSharedTripRoute(await rpc(client, who, ride, 'select_trip_route', { p_ride_id: ride, p_revision: revision, p_mode: mode }, signal), ride);
}
export async function ensureSharedTripRoute(client: SupabaseClient, who: string, ride: string, signal: AbortSignal): Promise<SharedTripRoute | 'pending' | 'unmapped'> {
  const auth = await session(client, who, ride, signal), config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY); if (!config) throw unavailable();
  try {
    const response = await fetch(config.url + '/functions/v1/shared-trip-route', { method: 'POST', redirect: 'error', signal, headers: { apikey: config.publishableKey, Authorization: 'Bearer ' + auth.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ rideId: ride }) });
    if (!response.ok || Number(response.headers.get('content-length') ?? 0) > 3200000) throw unavailable(); const raw = await response.text(); if (raw.length > 3200000 || signal.aborted) throw unavailable(); const data = JSON.parse(raw) as unknown;
    if (data && typeof data === 'object' && Object.keys(data).length === 1) { if ('pending' in data && data.pending === true) return 'pending'; if ('unmapped' in data && data.unmapped === true) return 'unmapped'; }
    return parseSharedTripRoute(data, ride);
  } catch { throw unavailable(); }
}
