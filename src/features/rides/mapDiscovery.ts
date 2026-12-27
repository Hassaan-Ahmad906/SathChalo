import { validPublicPoint, type PublicPoint } from './mapConfig';
import type { RideMap } from './rideRepository';
export function publicDistanceKm(a: PublicPoint, b: PublicPoint): number {
  if (!validPublicPoint(a) || !validPublicPoint(b)) return Infinity;
  const radians = Math.PI / 180, lat = (b.latitude - a.latitude) * radians, lon = (b.longitude - a.longitude) * radians;
  const h = Math.sin(lat / 2) ** 2 + Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) * Math.sin(lon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
// Bounded pilot discovery: intersect eligible server results with their authorized public pins.
export function matchingMapIds(maps: RideMap[], from: PublicPoint | null, to: PublicPoint | null, radiusKm = 5): Set<string> {
  if (!Number.isFinite(radiusKm) || radiusKm < 0.1 || radiusKm > 100) return new Set();
  return new Set(maps.filter(map => {
    if (to && (!map.routePlan || publicDistanceKm(to, map.routePlan.destination) > radiusKm)) return false;
    const pickups = map.points.flatMap(p => p.latitude !== null && p.longitude !== null ? [{ latitude: p.latitude, longitude: p.longitude }] : []);
    if (map.routePlan) pickups.push(map.routePlan.origin);
    return !from || pickups.some(point => publicDistanceKm(from, point) <= radiusKm);
  }).map(map => map.rideId));
}
