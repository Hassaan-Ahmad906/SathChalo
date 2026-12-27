import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { MapCanvas, type MapMarker } from './MapCanvas';
import { RoadRouteMap } from './RoadRouteMap';
import type { PublicPoint } from './mapConfig';
import { useTripLocations } from './useTripLocations';
import { SharedTripMap } from './SharedTripMap';
type Props = { client: SupabaseClient; accountId: string; rideId: string; available?: boolean; started?: boolean; ended?: boolean };
export function LiveTripMap(props: Props) {
  const [open, setOpen] = useState(false);
  const [autoOpened, setAutoOpened] = useState(false);
  useEffect(() => { if (props.started && !autoOpened) queueMicrotask(() => { setOpen(true); setAutoOpened(true); }); }, [props.started, autoOpened]);
  useEffect(() => { if (props.ended) queueMicrotask(() => setOpen(false)); }, [props.ended]);
  return <>{props.available !== false && <Button label="Live trip map" kind="secondary" onPress={() => setOpen(true)} />}<Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>{open && <LiveContents {...props} close={() => setOpen(false)} />}</Modal></>;
}
function LiveContents({ client, accountId, rideId, close }: Props & { close: () => void }) {
  const live = useTripLocations(client, accountId, rideId), [consent, setConsent] = useState(false), [centerKey, setCenterKey] = useState<string | null>(null), [navigate, setNavigate] = useState<{ key: string; from: PublicPoint; to: PublicPoint } | null>(null);
  const markers: MapMarker[] = live.people.flatMap(p => p.point ? [{ ...p.point, id: p.key, label: p.mine ? 'You' : p.name, kind: p.mine ? 'self' : p.role }] : []);
  const mine = live.people.find(p => p.mine)?.point, target = live.people.find(p => p.key === navigate?.key && !p.mine)?.point;
  const center = live.people.find(p => p.key === centerKey)?.point ?? undefined;
  useEffect(() => { if (!mine || !target) queueMicrotask(() => setNavigate(null)); }, [mine, target]);
  return <Screen title="Live trip map" testID="screen-live-trip-map" onBack={close} footer={live.sharing ? <Button label="Stop sharing my location" onPress={live.stop} /> : <Button label={live.starting ? 'Starting location…' : 'Share my live location'} disabled={!consent || live.starting || !live.data} onPress={() => void live.start()} />}>
    {live.data?.status === 'in_progress' ? <SharedTripMap client={client} accountId={accountId} rideId={rideId} people={live.people} refreshKey={live.data.serverTime} /> : mine && target && navigate ? <RoadRouteMap automatic={false} client={client} accountId={accountId} points={[navigate.from, navigate.to]} markers={markers} center={center} directionsLabel="Calculate route to meeting" /> : <MapCanvas points={markers} markers={markers} center={center} />}
    {live.busy && !live.data && <ActivityIndicator accessibilityLabel="Loading live trip map" />}
    {!live.sharing && <FormCard><AppText variant="label">Share for this trip</AppText><AppText tone="muted">Only your confirmed driver or passengers can see you. Sharing pauses when you leave this screen or close the app.</AppText><Checkbox label="Share my location with confirmed trip participants" checked={consent} onChange={setConsent} disabled={live.starting} /></FormCard>}
    {live.sharing && <AppText variant="label" tone="brandDark">Your location is shared · keep this screen open</AppText>}
    {!live.data && <AppText tone="muted">Available from one hour before departure and during the active trip.</AppText>}
    {live.data?.status !== 'in_progress' && live.people.map(p => <FormCard key={p.key}><View style={{ gap: 8 }}><AppText variant="label">{p.mine ? 'You' : p.name} · {p.role === 'driver' ? 'Driver' : 'Passenger'}</AppText><AppText variant="caption" tone={p.point ? 'brandDark' : 'muted'}>{p.point ? 'Location shared' : 'Location not shared or update expired'}</AppText>{p.point && <Button label={p.mine ? 'Show my location' : `Locate ${p.name}`} kind="ghost" onPress={() => setCenterKey(p.key)} />}{!p.mine && p.point && mine && <Button label={`Route to ${p.name}`} kind="secondary" onPress={() => setNavigate({ key: p.key, from: mine, to: p.point! })} />}</View></FormCard>)}
    {live.data?.status !== 'in_progress' && mine && target && <AppText variant="caption" tone="muted">Calculating directions sends these two locations to the directions provider (MapTiler on Android; openrouteservice on PC). Estimated route only; arrange your public meeting point together.</AppText>}
    {!!live.notice && <AppText accessibilityRole="alert" tone="muted">{live.notice}</AppText>}
    <Button label="Refresh locations" kind="ghost" disabled={live.busy} onPress={() => void live.refresh()} />
  </Screen>;
}
