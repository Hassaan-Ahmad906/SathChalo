import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { Map as WebMap, GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { InfoBanner } from '@/components/InfoBanner';
import { useTheme } from '@/theme/ThemeProvider';
import { freeMapStyle, validPublicPoint } from './mapConfig';
import { loadMapRuntime } from './mapRuntime.web';
import { useMapLocation } from './useMapLocation';
import { MapLocationControl } from './MapLocationControl';
import type { MapCanvasProps } from './MapCanvas';

// Browser-only, lazy import: static rendering never evaluates WebGL/DOM code.
export function MapCanvas(props: MapCanvasProps) {
  const { dark } = useTheme();
  const location = useMapLocation(!props.points.length && !props.center, JSON.stringify(props.center ?? props.points));
  const markers = [...(props.markers ?? []), ...(location.position ? [{ ...location.position, id: 'device-position', label: location.position.accuracy > 1000 ? 'Approximate location' : 'You', kind: 'self' as const }] : [])];
  return <View><WebCanvas key={String(dark)} {...props} center={location.center ?? props.center} centerZoom={location.center ? (location.position!.accuracy > 1000 ? 11 : 14) : props.centerZoom} markers={markers} dark={dark} /><MapLocationControl busy={location.busy} notice={location.notice} onPress={() => void location.locate()} /></View>;
}
function WebCanvas(props: MapCanvasProps & { dark: boolean }) {
  const host = useRef<HTMLDivElement>(null), map = useRef<WebMap | null>(null), latest = useRef(props);
  const fitted = useRef('');
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const { dark } = props;
  useEffect(() => { latest.current = props; }, [props]);
  useEffect(() => {
    let disposed = false;
    const timeout = setTimeout(() => { if (!disposed) { map.current?.remove(); map.current = null; setFailed(true); } }, 20000);
    void loadMapRuntime().then(sdk => {
      if (disposed || !host.current) return;
      const p = latest.current, first = p.center ?? p.points[0];
      const instance = new sdk.Map({ container: host.current, style: freeMapStyle(dark), center: first ? [first.longitude, first.latitude] : [69.3, 30.3], zoom: first ? 13 : 5.3, attributionControl: false });
      map.current = instance;
      instance.addControl(new sdk.AttributionControl({ compact: false }), 'bottom-left');
      instance.addControl(new sdk.NavigationControl({ showCompass: false }), 'top-right');
      instance.on('click', e => { if (validPublicPoint({ latitude: e.lngLat.lat, longitude: e.lngLat.lng })) latest.current.onPick?.({ latitude: Number(e.lngLat.lat.toFixed(6)), longitude: Number(e.lngLat.lng.toFixed(6)) }); });
      instance.on('load', () => {
        if (disposed || map.current !== instance) return;
        clearTimeout(timeout);
        for (const id of ['stops', 'alternative', 'completed', 'road', 'people']) instance.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        instance.addLayer({ id: 'alternative-line', type: 'line', source: 'alternative', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': dark ? '#8BA49C' : '#9EADB9', 'line-opacity': 0.55, 'line-width': 4 } });
        instance.addLayer({ id: 'completed-line', type: 'line', source: 'completed', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#8CA29A', 'line-width': 5, 'line-opacity': 0.7 } });
        instance.addLayer({ id: 'road-casing', type: 'line', source: 'road', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': dark ? '#101C17' : '#FFFFFF', 'line-width': 9 } });
        instance.addLayer({ id: 'road-line', type: 'line', source: 'road', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': dark ? '#58D4B2' : '#087F6D', 'line-width': 6 } });
        instance.addLayer({ id: 'stops-dots', type: 'circle', source: 'stops', paint: { 'circle-radius': 12, 'circle-color': '#087F6D', 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } });
        instance.addLayer({ id: 'people-dots', type: 'circle', source: 'people', paint: { 'circle-radius': 10, 'circle-color': ['match', ['get', 'kind'], 'driver', '#2979FF', 'self', '#2979FF', '#E8A23B'], 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } });
        instance.addLayer({ id: 'stop-labels', type: 'symbol', source: 'stops', layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-font': ['Noto Sans Regular'], 'text-allow-overlap': true }, paint: { 'text-color': '#FFFFFF' } });
        instance.addLayer({ id: 'people-labels', type: 'symbol', source: 'people', layout: { 'text-field': ['get', 'label'], 'text-size': 13, 'text-font': ['Noto Sans Regular'], 'text-anchor': 'top', 'text-offset': [0, 1.2], 'text-max-width': 10 }, paint: { 'text-color': dark ? '#EAF5F0' : '#102F2B', 'text-halo-color': dark ? '#101C17' : '#FFFFFF', 'text-halo-width': 2 } });
        const points = latest.current.points;
        if (points.length > 1) { const bounds = new sdk.LngLatBounds(); points.forEach(p => bounds.extend([p.longitude, p.latitude])); instance.fitBounds(bounds, { padding: 50, maxZoom: 15, duration: 0 }); }
        setReady(true); latest.current.onReady?.();
      });
      // Do not forward provider errors/resource URLs into application logs.
      instance.on('error', () => {});
    }).catch(() => { if (!disposed) { clearTimeout(timeout); map.current?.remove(); map.current = null; setFailed(true); } });
    return () => { disposed = true; clearTimeout(timeout); map.current?.remove(); map.current = null; };
  }, [dark]);
  useEffect(() => {
    const instance = map.current; if (!instance || !ready || failed) return;
    const boundsPoints = [...props.points, ...(props.route ?? []), ...(props.alternativeRoute ?? []), ...(props.completedRoute ?? [])];
    const fitKey = props.fitKey ?? (props.markers?.length ? String(props.points.length) + JSON.stringify(props.route ?? []) : JSON.stringify(boundsPoints));
    if (!props.center && props.points.length && fitKey !== fitted.current) {
      fitted.current = fitKey; const lng = boundsPoints.map(p => p.longitude), lat = boundsPoints.map(p => p.latitude);
      if (props.points.length > 1 && (Math.min(...lng) !== Math.max(...lng) || Math.min(...lat) !== Math.max(...lat))) instance.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], { padding: 50, maxZoom: 15, duration: 300 });
      else instance.easeTo({ center: [props.points[0]!.longitude, props.points[0]!.latitude], zoom: 14, duration: 300 });
    }
    const features = (points: typeof props.points) => points.filter(validPublicPoint).map((p, i) => ({ type: 'Feature' as const, properties: { label: props.pointLabels?.[i] ?? '' }, geometry: { type: 'Point' as const, coordinates: [p.longitude, p.latitude] } }));
    (instance.getSource('stops') as GeoJSONSource).setData({ type: 'FeatureCollection', features: features(props.points) });
    (instance.getSource('people') as GeoJSONSource).setData({ type: 'FeatureCollection', features: (props.markers ?? []).map(p => ({ type: 'Feature', properties: { kind: p.kind, label: p.label.slice(0, 40) }, geometry: { type: 'Point', coordinates: [p.longitude, p.latitude] } })) });
    (instance.getSource('completed') as GeoJSONSource).setData(props.completedRoute?.length ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: props.completedRoute.map(p => [p.longitude, p.latitude]) } } : { type: 'FeatureCollection', features: [] });
    (instance.getSource('alternative') as GeoJSONSource).setData(props.alternativeRoute?.length ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: props.alternativeRoute.map(p => [p.longitude, p.latitude]) } } : { type: 'FeatureCollection', features: [] });
    (instance.getSource('road') as GeoJSONSource).setData(props.route?.length ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: props.route.map(p => [p.longitude, p.latitude]) } } : { type: 'FeatureCollection', features: [] });
  }, [props, ready, failed]);
  useEffect(() => { if (ready && props.center) map.current?.easeTo({ center: [props.center.longitude, props.center.latitude], zoom: props.centerZoom ?? 14, duration: 300 }); }, [props.center, props.centerZoom, ready]);
  return <View style={[styles.frame, { height: props.height ?? 320 }]} testID="interactive-web-map">
    {!failed && <div ref={host} aria-label="Interactive trip map" style={{ width: '100%', height: '100%', position: 'absolute' }} />}
    {!ready && !failed && <View pointerEvents="none" style={styles.loading}><ActivityIndicator accessibilityLabel="Loading map" /></View>}
    {failed && <InfoBanner title="Map unavailable">Your public landmark list is still available.</InfoBanner>}
  </View>;
}
const styles = StyleSheet.create({ frame: { height: 320, borderRadius: 20, overflow: 'hidden', backgroundColor: '#142B22' }, loading: { position: 'absolute', top: 16, alignSelf: 'center' } });
