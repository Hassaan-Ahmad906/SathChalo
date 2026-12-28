import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import Info from 'lucide-react-native/icons/info';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { InfoBanner } from '@/components/InfoBanner';
import { useTheme } from '@/theme/ThemeProvider';
import { freeMapStyle, validPublicPoint } from './mapConfig';
import { loadMapRuntime } from './mapRuntime.native';
import { useMapLocation } from './useMapLocation';
import { MapLocationControl } from './MapLocationControl';
import type { MapCanvasProps } from './MapCanvas';
class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <Unavailable /> : this.props.children; }
}
function Unavailable({ reason = 'render' }: { reason?: string }) { return <View testID={`map-unavailable-${reason}`}><InfoBanner title="Map unavailable">Keep the public landmark name and continue. Try the map again later.</InfoBanner></View>; }
export function MapCanvas(props: MapCanvasProps) {
  const location = useMapLocation(!props.points.length && !props.center, JSON.stringify(props.center ?? props.points));
  const markers = [...(props.markers ?? []), ...(location.position ? [{ ...location.position, id: 'device-position', label: location.position.accuracy > 1000 ? 'Approximate location' : 'You', kind: 'self' as const }] : [])];
  return <View><MapBoundary><NativeMap {...props} center={location.center ?? props.center} centerZoom={location.center ? (location.position!.accuracy > 1000 ? 11 : 14) : props.centerZoom} markers={markers} /></MapBoundary><MapLocationControl busy={location.busy} notice={location.notice} onPress={() => void location.locate()} /></View>;
}
function NativeMap({ points, waypoints, route, alternativeRoute, completedRoute, fitKey, height = 320, pointLabels, markers = [], onPick, center, centerZoom, onReady }: MapCanvasProps) {
  const [sdk, setSdk] = useState<typeof import('@maplibre/maplibre-react-native') | null>(null), [failure, setFailure] = useState<string | null>(null), [ready, setReady] = useState(false);
  const camera = useRef<CameraRef>(null), { colors, dark } = useTheme();
  const fitted = useRef('');
  const style = freeMapStyle(dark);
  useEffect(() => {
    if (!style) return;
    let mounted = true;
    async function load() { try {
      // Lazy load so an old development APK still reaches Home and list fallback.
      const native = await loadMapRuntime();
      if (!mounted) return;
      setSdk(native);
    } catch { if (mounted) setFailure('module'); } }
    void load(); return () => { mounted = false; };
  }, [style]);
  useEffect(() => { if (ready || failure) return; const timer = setTimeout(() => setFailure('timeout'), 20000); return () => clearTimeout(timer); }, [ready, failure]);
  useEffect(() => { if (ready && center && validPublicPoint(center)) camera.current?.easeTo({ center: [center.longitude, center.latitude], zoom: centerZoom ?? 14, duration: 300 }); }, [center, centerZoom, sdk, ready]);
  useEffect(() => {
    if (!ready || center || !points.length) return;
    const boundsPoints = [...points, ...(route ?? []), ...(alternativeRoute ?? []), ...(completedRoute ?? [])];
    const next = fitKey ?? (markers.length ? String(points.length) + JSON.stringify(route ?? []) : JSON.stringify(boundsPoints));
    if (next === fitted.current) return; fitted.current = next;
    const lng = boundsPoints.map(p => p.longitude), lat = boundsPoints.map(p => p.latitude);
    if (points.length > 1 && (Math.min(...lng) !== Math.max(...lng) || Math.min(...lat) !== Math.max(...lat))) camera.current?.fitBounds([Math.min(...lng), Math.min(...lat), Math.max(...lng), Math.max(...lat)], { padding: { top: 40, bottom: 64, left: 32, right: 32 }, duration: 300 });
    else camera.current?.easeTo({ center: [points[0]!.longitude, points[0]!.latitude], zoom: 14, duration: 300 });
  }, [points, route, alternativeRoute, completedRoute, fitKey, ready, center, markers.length]);
  if (!style || failure) return <Unavailable reason={!style ? 'configuration' : failure ?? 'render'} />;
  if (!sdk) return <ActivityIndicator accessibilityLabel="Preparing map" />;
  const { Map, Camera, GeoJSONSource, Layer } = sdk, first = center ?? points[0];
  const lngs = points.map(p => p.longitude), lats = points.map(p => p.latitude);
  const spread = points.length > 1 && (Math.max(...lngs) !== Math.min(...lngs) || Math.max(...lats) !== Math.min(...lats));
  return <View style={[styles.container, { backgroundColor: colors.tint, height }]}>
    <Map testID="public-pickup-map" style={styles.map} mapStyle={style} androidView="texture" attribution={false} logo={false} compass
      onDidFinishLoadingMap={() => { setReady(true); onReady?.(); }} onDidFailLoadingMap={() => setFailure('style')}
      onPress={event => { const [longitude, latitude] = event.nativeEvent.lngLat; const point = { latitude, longitude }; if (onPick && validPublicPoint(point)) onPick({ latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) }); }}>
      <Camera ref={camera} initialViewState={spread && !center ? { bounds: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)], padding: { top: 40, bottom: 64, left: 32, right: 32 } } : { center: first ? [first.longitude, first.latitude] : [69.3, 30.3], zoom: first ? 13 : 5.3 }} />
      {!!alternativeRoute?.length && <GeoJSONSource id="alternative-route" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: alternativeRoute.map(p => [p.longitude, p.latitude]) } }}><Layer id="alternative-route-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': dark ? '#8BA49C' : '#9EADB9', 'line-opacity': 0.55, 'line-width': 4 }} /></GeoJSONSource>}
      {!!completedRoute?.length && <GeoJSONSource id="completed-route" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: completedRoute.map(p => [p.longitude, p.latitude]) } }}><Layer id="completed-route-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': '#8CA29A', 'line-width': 5, 'line-opacity': 0.7 }} /></GeoJSONSource>}
      {!!route?.length && <GeoJSONSource id="road-route" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.map(p => [p.longitude, p.latitude]) } }}>
        <Layer id="road-route-casing" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': colors.surface, 'line-width': 9 }} />
        <Layer id="road-route-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': colors.brand, 'line-width': 6 }} />
      </GeoJSONSource>}
      {!route?.length && waypoints && points.length > 1 && <GeoJSONSource id="public-waypoint-line" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points.map(p => [p.longitude, p.latitude]) } }}>
        <Layer id="public-waypoint-dashes" type="line" paint={{ 'line-color': '#087F6D', 'line-width': 3, 'line-dasharray': [2, 2] }} />
      </GeoJSONSource>}
      {!!points.length && <GeoJSONSource id="public-pickups" data={{ type: 'FeatureCollection', features: points.filter(validPublicPoint).map((p, i) => ({ type: 'Feature', properties: { sequence: i + 1, label: pointLabels?.[i] ?? '' }, geometry: { type: 'Point', coordinates: [p.longitude, p.latitude] } })) }}>
        <Layer id="public-pickup-dots" type="circle" paint={{ 'circle-radius': pointLabels ? 12 : 8, 'circle-color': '#087F6D', 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' }} />
        {!!pointLabels && <Layer id="public-point-labels" type="symbol" layout={{ 'text-field': ['get', 'label'], 'text-size': 12, 'text-font': ['Noto Sans Regular'], 'text-allow-overlap': true }} paint={{ 'text-color': '#FFFFFF' }} />}
      </GeoJSONSource>}
      {!!markers.length && <GeoJSONSource id="trip-people" data={{ type: 'FeatureCollection', features: markers.filter(validPublicPoint).map(p => ({ type: 'Feature', properties: { kind: p.kind, label: p.label.slice(0, 40) }, geometry: { type: 'Point', coordinates: [p.longitude, p.latitude] } })) }}>
        <Layer id="trip-people-dots" type="circle" paint={{ 'circle-radius': 10, 'circle-color': ['match', ['get', 'kind'], 'driver', '#2979FF', 'self', '#2979FF', '#E8A23B'], 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF', 'circle-opacity-transition': { duration: 500 } }} />
        <Layer id="trip-people-labels" type="symbol" layout={{ 'text-field': ['get', 'label'], 'text-size': 13, 'text-font': ['Noto Sans Regular'], 'text-anchor': 'top', 'text-offset': [0, 1.2], 'text-max-width': 10 }} paint={{ 'text-color': colors.ink, 'text-halo-color': colors.surface, 'text-halo-width': 2 }} />
      </GeoJSONSource>}
    </Map>
    {!ready && <View pointerEvents="none" style={[styles.loading, { backgroundColor: colors.surface }]}><ActivityIndicator accessibilityLabel="Loading map" /></View>}
    <Pressable accessibilityRole="link" accessibilityLabel="OpenFreeMap attribution" style={[styles.logo, { backgroundColor: colors.surface }]} onPress={() => void Linking.openURL('https://openfreemap.org/').catch(() => {})}><AppText variant="caption" tone="brandDark">OpenFreeMap · © OpenMapTiles</AppText><AppText variant="caption">© OpenStreetMap</AppText></Pressable>
    <View style={styles.attribution}><IconButton label="Map data attribution" icon={Info} raised onPress={() => Alert.alert('Map credits', 'OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors.\nRendered with MapLibre.', [
      { text: 'OpenMapTiles', onPress: () => void Linking.openURL('https://openmaptiles.org/').catch(() => {}) },
      { text: 'OpenStreetMap', onPress: () => void Linking.openURL('https://www.openstreetmap.org/copyright').catch(() => {}) },
      { text: 'Close', style: 'cancel' },
    ], { cancelable: true })} /></View>
  </View>;
}
const styles = StyleSheet.create({ container: { height: 320, borderRadius: 20, overflow: 'hidden' }, map: { flex: 1 }, loading: { position: 'absolute', top: 16, alignSelf: 'center', gap: 8, padding: 12, borderRadius: 12 },
  logo: { position: 'absolute', bottom: 8, left: 8, minWidth: 83, minHeight: 48, padding: 8, backgroundColor: '#FFFFFF', borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, attribution: { position: 'absolute', bottom: 8, right: 8 } });
