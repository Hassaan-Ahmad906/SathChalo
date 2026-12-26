import type { SupabaseClient } from '@supabase/supabase-js';
import { validPublicPoint, type PublicPoint } from './mapConfig';
import { isUuid } from './rideRepository';
export type LocationSample = PublicPoint & { accuracy: number; sampledAt: number };
export type TripPerson = { key: string; name: string; role: 'driver' | 'passenger'; mine: boolean; point: PublicPoint | null; updatedAt: string | null; expiresAt: string | null };
export type TripLocations = { rideId: string; status?: 'open' | 'in_progress'; serverTime: string; role: 'driver' | 'passenger'; participants: TripPerson[] };
export class LocationError extends Error {}
export function validLocationSample(p: LocationSample, now = Date.now()) {
  return validPublicPoint(p) && Number.isFinite(p.accuracy) && p.accuracy >= 0 && p.accuracy <= 200 && Number.isFinite(p.sampledAt) && p.sampledAt >= now - 30000 && p.sampledAt <= now + 5000;
}
export function parseTripLocations(value: unknown, expectedRide: string): TripLocations {
  const fail = () => new LocationError('Live locations are unavailable for this trip.');
  if (!value || typeof value !== 'object') throw fail();
  const r = value as TripLocations;
  if (r.rideId !== expectedRide || (r.status !== undefined && !['open', 'in_progress'].includes(r.status)) || !['driver', 'passenger'].includes(r.role) || !Number.isFinite(Date.parse(r.serverTime)) || !Array.isArray(r.participants) || r.participants.length < 2 || r.participants.length > 9) throw fail();
  const participants = r.participants.map(p => {
    if (!p || typeof p.key !== 'string' || (p.key !== 'driver' && !/^passenger:[0-9a-f-]{36}$/i.test(p.key)) || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 120 || /[\x00-\x1f]/.test(p.name) || !['driver', 'passenger'].includes(p.role) || typeof p.mine !== 'boolean'
      || (p.point !== null && (!validPublicPoint(p.point) || !p.updatedAt || !p.expiresAt || !Number.isFinite(Date.parse(p.updatedAt)) || !Number.isFinite(Date.parse(p.expiresAt)) || Date.parse(p.updatedAt) > Date.parse(r.serverTime) + 1000 || Date.parse(p.expiresAt) > Date.parse(r.serverTime) + 61000))) throw fail();
    return { key: p.key, name: p.name, role: p.role, mine: p.mine, point: p.point ? { latitude: p.point.latitude, longitude: p.point.longitude } : null, updatedAt: p.updatedAt, expiresAt: p.expiresAt };
  });
  if (new Set(participants.map(p => p.key)).size !== participants.length || participants.filter(p => p.mine).length !== 1 || participants.filter(p => p.role === 'driver').length !== 1 || (r.role === 'passenger' && participants.some(p => !p.mine && p.role === 'passenger'))) throw fail();
  return { rideId: expectedRide, ...(r.status ? { status: r.status } : {}), serverTime: r.serverTime, role: r.role, participants };
}
async function call(client: SupabaseClient, who: string, name: string, args: Record<string, unknown>, signal: AbortSignal) {
  const session = await client.auth.getSession();
  if (!isUuid(who) || session.error || session.data.session?.user.id !== who || signal.aborted) throw new LocationError('Sign in again to use trip locations.');
  try {
    const result = await client.rpc(name, args).abortSignal(signal);
    if (signal.aborted || result.error) throw new LocationError(result.error?.code === '42501' ? 'Live sharing needs a confirmed trip near departure and current approvals.' : result.error?.code === '54000' ? 'Live sharing is temporarily unavailable. Try again later.' : 'Live locations are unavailable. Try again later.');
    return result.data as unknown;
  } catch(e) { throw e instanceof LocationError ? e : new LocationError('Check your connection before sharing your location.'); }
}
export async function readTripLocations(client: SupabaseClient, who: string, ride: string, signal: AbortSignal) {
  if (!isUuid(ride)) throw new LocationError('Open a confirmed trip.');
  return parseTripLocations(await call(client, who, 'get_trip_locations', { p_ride_id: ride }, signal), ride);
}
export async function beginTripLocation(client: SupabaseClient, who: string, ride: string, session: string, signal: AbortSignal) {
  if (!isUuid(ride) || !isUuid(session) || await call(client, who, 'begin_trip_location', { p_ride_id: ride, p_session_id: session }, signal) !== true) throw new LocationError('Location sharing could not start.');
}
export async function updateTripLocation(client: SupabaseClient, who: string, ride: string, session: string, point: LocationSample, signal: AbortSignal) {
  if (!isUuid(ride) || !isUuid(session) || !validLocationSample(point)) throw new LocationError('Waiting for a fresh, more accurate GPS location.');
  const result = await call(client, who, 'update_trip_location', { p_ride_id: ride, p_session_id: session, p_latitude: point.latitude, p_longitude: point.longitude, p_accuracy: point.accuracy, p_sampled_at: new Date(point.sampledAt).toISOString() }, signal);
  if (typeof result !== 'boolean') throw new LocationError('Location sharing could not be confirmed.');
  return result;
}
export async function stopTripLocation(client: SupabaseClient, who: string, ride: string, session: string, signal: AbortSignal) {
  if (!isUuid(ride) || !isUuid(session)) return;
  await call(client, who, 'stop_trip_location', { p_ride_id: ride, p_session_id: session }, signal);
}
