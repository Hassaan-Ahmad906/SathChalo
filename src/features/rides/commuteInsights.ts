import type { MatchedRide } from './rideRepository';
import type { RouteCache } from './RoadRouteMap';
import type { PublicPoint } from './mapConfig';
import type { RoutingMode } from './roadRouting';

export type CommuteOrder = 'recommended' | 'departure' | 'contribution';
/** Sort only the server-authorized result set. Never expands eligibility. */
export function sortCommutes(rides: MatchedRide[], order: CommuteOrder) {
  if (order === 'recommended') return [...rides];
  return [...rides].sort((a, b) => (order === 'contribution' ? a.contribution - b.contribution : Date.parse(a.departureAt) - Date.parse(b.departureAt)) || a.id.localeCompare(b.id));
}
export function commuteSummary(rides: MatchedRide[]) {
  return { count: rides.length, lowest: rides.length ? Math.min(...rides.map(ride => ride.contribution)) : null };
}
/** Reuse the exact current account/path/mode cache; no provider call or GPS inference. */
export function freshRouteDistance(cache: RouteCache, account: string, points: PublicPoint[], mode: RoutingMode, now = Date.now()) {
  if (points.length < 2) return null;
  const hit = cache.get(account + ':' + mode + ':' + JSON.stringify(points));
  if (!hit || now - hit.at < 0 || now - hit.at >= 900000 || hit.route.mode !== mode || !Number.isFinite(hit.route.distanceKm) || hit.route.distanceKm <= 0 || hit.route.distanceKm > 3000) return null;
  const distance = hit.route.distanceKm.toFixed(2);
  return Number(distance) > 0 ? distance : null;
}

export type RecentCommute = { origin: string; destination: string; time: string; count: number };
/** Session-only, explicit opt-in. Never infer from GPS or incomplete/cancelled trips. */
export function recentCommute(trips: import('./rideRepository').Trip[], now = Date.now()): RecentCommute | null {
  const seen = new Set<string>(), groups = new Map<string, { origin: string; destination: string; latest: number; times: Map<string, number>; count: number }>();
  for (const trip of trips.slice(0, 50)) {
    const at = Date.parse(trip.departureAt), age = now - at;
    if (seen.has(trip.rideId) || trip.rideStatus !== 'completed' || (trip.role === 'passenger' && trip.bookingStatus !== 'completed') || !Number.isFinite(at) || age < 0 || age > 90 * 86400000) continue;
    seen.add(trip.rideId);
    const origin = trip.origin.trim(), destination = trip.destination.trim(); if (!origin || !destination) continue;
    const key = JSON.stringify([origin.toLowerCase(), destination.toLowerCase()]), local = new Date(at + 5 * 3600000);
    const time = String(local.getUTCHours()).padStart(2, '0') + ':' + (local.getUTCMinutes() < 30 ? '00' : '30');
    const group = groups.get(key) ?? { origin, destination, latest: at, times: new Map<string, number>(), count: 0 };
    group.count++; group.latest = Math.max(group.latest, at); group.times.set(time, (group.times.get(time) ?? 0) + 1); groups.set(key, group);
  }
  const winner = [...groups.values()].filter(g => g.count >= 2).sort((a, b) => b.count - a.count || b.latest - a.latest || a.origin.localeCompare(b.origin))[0];
  if (!winner) return null;
  const time = [...winner.times].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];
  return { origin: winner.origin, destination: winner.destination, time, count: winner.count };
}
