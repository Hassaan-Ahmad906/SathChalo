import { InfoBanner } from '@/components/InfoBanner';
import type { PublicPoint } from './mapConfig';
export type MapMarker = PublicPoint & { id: string; label: string; kind: 'driver' | 'passenger' | 'self' };
export type MapCanvasProps = { points: PublicPoint[]; waypoints?: boolean; route?: PublicPoint[]; alternativeRoute?: PublicPoint[]; completedRoute?: PublicPoint[]; fitKey?: string; height?: number; pointLabels?: string[]; markers?: MapMarker[]; onPick?: (point: PublicPoint) => void; center?: PublicPoint; centerZoom?: number; onReady?: () => void };
export function MapCanvas(_props: MapCanvasProps) {
  return <InfoBanner title="Use the landmark list">Interactive maps are available in the Android app. Public meeting names remain available here.</InfoBanner>;
}
