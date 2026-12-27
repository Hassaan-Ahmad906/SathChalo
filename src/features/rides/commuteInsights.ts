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
