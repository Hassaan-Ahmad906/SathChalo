import { validPublicPoint, type PublicPoint } from './mapConfig';
export type MapPosition = PublicPoint & { accuracy: number; sampledAt: number };
export function usableMapPosition(p: MapPosition, now = Date.now()) {
  return validPublicPoint(p) && Number.isFinite(p.accuracy) && p.accuracy >= 0 && p.accuracy <= 10000
    && Number.isFinite(p.sampledAt) && now - p.sampledAt >= -5000 && now - p.sampledAt <= 120000;
}
