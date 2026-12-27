import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { IconButton } from '@/components/IconButton';
import { MapCanvas, type MapMarker } from './MapCanvas';
import { RouteOptions } from './RouteOptions';
import { routeSummary } from './roadRouting';
import { routeProgress } from './routeProgress';
import { useSharedTripRoute } from './useSharedTripRoute';
import type { TripPerson } from './tripLocationRepository';
export function SharedTripMap({ client, accountId, rideId, people, refreshKey }: { client: SupabaseClient; accountId: string; rideId: string; people: TripPerson[]; refreshKey?: string }) {
  const shared = useSharedTripRoute(client, accountId, rideId, true, refreshKey), [options, setOptions] = useState(false), [focus, setFocus] = useState<'driver' | 'self' | null>(null);
  const data = shared.data, route = data ? data.mode === 'shortest' ? data.shortest : data.fastest : null, alternative = data ? data.mode === 'shortest' ? data.fastest : data.shortest : null;
  const driver = people.find(person => person.role === 'driver')?.point, lat = driver?.latitude, lon = driver?.longitude;
  const mine = people.find(person => person.mine)?.point;
  const progress = useMemo(() => route && lat !== undefined && lon !== undefined ? routeProgress(route, { latitude: lat, longitude: lon }) : null, [route, lat, lon]);
  const markers: MapMarker[] = people.flatMap(p => p.point ? [{ ...p.point, id: p.key, label: p.mine ? p.role === 'driver' ? 'You · driver' : 'You' : p.role === 'driver' ? 'Driver' : p.name, kind: p.mine ? 'self' : p.role }] : []);
  return <View style={{ gap: 12 }} testID="shared-trip-route">
    {data && route ? <>
      <View style={{ gap: 4 }}><AppText variant="heading">{data.destination}</AppText><AppText tone="brandDark" variant="label">{progress && !progress.offRoute ? `${progress.remainingKm.toFixed(1)} km left · about ${Math.max(1, Math.round(progress.remainingSeconds / 60))} min` : routeSummary(route)}</AppText></View>
      <MapCanvas height={380} points={data.waypoints} pointLabels={data.waypoints.map((_, i) => i === 0 ? 'A' : i === data.waypoints.length - 1 ? 'B' : String(i))} route={progress && !progress.offRoute ? progress.ahead : route.points} completedRoute={progress && !progress.offRoute ? progress.completed : undefined} alternativeRoute={alternative?.points} markers={markers} fitKey={`${rideId}:${data.revision}:${focus ?? 'whole'}`} center={focus === 'driver' ? driver ?? undefined : focus === 'self' ? mine ?? undefined : undefined} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><View style={{ flex: 1 }}><Button label={focus ? 'Show whole route' : 'Follow driver'} kind="secondary" disabled={!driver && !focus} onPress={() => setFocus(value => value ? null : 'driver')} /></View><IconButton label="Locate myself" icon={LocateFixed} disabled={!mine} onPress={() => setFocus('self')} />{data.role === 'driver' && <View style={{ flex: 1 }}><Button label="Route options" kind="secondary" disabled={shared.writing || !data.shortest} onPress={() => setOptions(true)} /></View>}</View>
      {data.role === 'driver' && <RouteOptions open={options} close={() => setOptions(false)} selected={data.mode} routes={{ fastest: data.fastest, ...(data.shortest ? { shortest: data.shortest } : {}) }} onSelect={mode => void shared.choose(mode)} />}
      {progress?.offRoute && <AppText tone="amber">The driver is away from the shared route.</AppText>}
      {!driver && <AppText variant="caption" tone="muted">Driver location is paused.</AppText>}
      <FormCard><AppText variant="label">A · {data.origin}</AppText><AppText variant="label">B · {data.destination}</AppText></FormCard>
      <AppText variant="caption" tone="muted">Driving estimates · no live traffic.</AppText>
      <Pressable accessibilityRole="link" accessibilityLabel="Shared route data licence and attribution" style={{ minHeight: 48, justifyContent: 'center' }} onPress={() => void Linking.openURL('https://creativecommons.org/licenses/by-sa/4.0/').catch(() => {})}><AppText variant="caption" tone="muted">Directions © HeiGIT/openrouteservice · CC BY-SA 4.0 · © OpenStreetMap.</AppText></Pressable>
    </> : <><MapCanvas points={markers} markers={markers} height={380} />{shared.busy ? <ActivityIndicator accessibilityLabel="Preparing shared trip route" /> : <AppText tone="muted">{shared.notice || 'Waiting for the shared route.'}</AppText>}</>}
    {shared.writing && <ActivityIndicator accessibilityLabel="Updating shared route" />}
    {!!shared.notice && data && <AppText accessibilityRole="alert" tone="muted">{shared.notice}</AppText>}
    {!shared.busy && !data && <Button label="Retry shared route" kind="ghost" onPress={() => void shared.refresh(true)} />}
  </View>;
}
