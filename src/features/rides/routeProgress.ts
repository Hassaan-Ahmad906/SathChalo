import type { PublicPoint } from './mapConfig';
import { publicDistanceKm } from './mapDiscovery';
import type { RoadRoute } from './roadRouting';
export function routeProgress(route: RoadRoute, point: PublicPoint) {
  const path = route.points; if (path.length < 2) return null;
  const lengths = path.slice(1).map((p, i) => publicDistanceKm(path[i]!, p)), total = lengths.reduce((a, b) => a + b, 0); if (!Number.isFinite(total) || total <= 0) return null;
  let closest = Infinity, chosen = 0, fraction = 0, projected = path[0]!;
  const scale = Math.cos(point.latitude * Math.PI / 180);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!, b = path[i + 1]!, x = (b.longitude - a.longitude) * scale, y = b.latitude - a.latitude, px = (point.longitude - a.longitude) * scale, py = point.latitude - a.latitude;
    const t = x * x + y * y > 0 ? Math.max(0, Math.min(1, (px * x + py * y) / (x * x + y * y))) : 0, q = { latitude: a.latitude + (b.latitude - a.latitude) * t, longitude: a.longitude + (b.longitude - a.longitude) * t }, distance = publicDistanceKm(point, q);
    if (distance < closest) { closest = distance; chosen = i; fraction = t; projected = q; }
  }
  const completed = lengths.slice(0, chosen).reduce((a, b) => a + b, 0) + lengths[chosen]! * fraction, remaining = Math.max(0, 1 - completed / total);
  return { remainingKm: route.distanceKm * remaining, remainingSeconds: route.durationSeconds * remaining, offRoute: closest > 0.25, completed: [...path.slice(0, chosen + 1), projected], ahead: [projected, ...path.slice(chosen + 1)] };
}
