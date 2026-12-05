import { InfoBanner } from '@/components/InfoBanner';
import type { PublicPoint } from './mapConfig';
export type MapCanvasProps = { points: PublicPoint[]; waypoints?: boolean; onPick?: (point: PublicPoint) => void; center?: PublicPoint; onReady?: () => void };
export function MapCanvas(_props: MapCanvasProps) {
  return <InfoBanner title="Use the landmark list">Interactive maps are available in the Android app. Public meeting names remain available here.</InfoBanner>;
}
