import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { MapCanvas } from './MapCanvas';
import { getDiscoveryMaps, getRideMap, type RideMap } from './rideRepository';
import { useRideTask } from './useRideTask';
type Item = { id: string; origin: string; destination: string };
type Props = { client: SupabaseClient; accountId: string; rides: Item[]; search?: { day: string; destination: string }; onOpenRide?: (id: string) => void };
export function RideMapPreview(props: Props) {
  const [open, setOpen] = useState(false), close = useCallback(() => setOpen(false), [setOpen]);
  return <><Button label={props.search ? 'Explore pickup maps' : 'View pickup map'} kind="secondary" onPress={() => setOpen(true)} />
    <Modal visible={open} animationType="slide" onRequestClose={close}>{open && <MapContents {...props} close={close} />}</Modal></>;
}
function MapContents({ client, accountId, rides, search, onOpenRide, close }: Props & { close: () => void }) {
  const [maps, setMaps] = useState<RideMap[] | null>(null), [selected, setSelected] = useState('');
  const clear = useCallback(() => { setMaps(null); close(); }, [close]), task = useRideTask(clear), { run, revision } = task;
  const ids = rides.map(r => r.id).join(','), day = search?.day, destination = search?.destination;
  useEffect(() => {
    void run(async (signal, current) => {
      if (current()) setMaps(null);
      const keys = ids.split(','), data = day !== undefined && destination !== undefined ? await getDiscoveryMaps(client, accountId, day, destination, keys, signal) : await getRideMap(client, accountId, keys[0]!, signal);
      if (current()) { setMaps(data); setSelected(data[0]?.rideId ?? ''); }
    });
  }, [ids, day, destination, client, accountId, revision, run]);
  const selectedMap = maps?.find(m => m.rideId === selected), item = rides.find(r => r.id === selected);
  const pins = selectedMap?.points.flatMap(p => p.latitude !== null && p.longitude !== null ? [{ latitude: p.latitude, longitude: p.longitude }] : []) ?? [];
  return <Screen title="Explore public pickups" testID="screen-ride-map" onBack={close} footer={onOpenRide && selectedMap ? <Button label="View this ride" onPress={() => { close(); onOpenRide(selectedMap.rideId); }} /> : <Button label={search ? 'Back to ride list' : 'Back to trip'} kind="secondary" onPress={close} />}>
        {task.busy && <ActivityIndicator accessibilityLabel="Loading public pickup maps" />}
        {!!task.notice && <><InfoBanner title="Map unavailable">{task.notice}</InfoBanner><Button label="Retry map" kind="secondary" disabled={task.busy} onPress={task.refresh} /></>}
        {maps?.length === 0 && <InfoBanner title="These rides have changed">Return to the list and update your search.</InfoBanner>}
        {!!maps?.length && <>
          {maps.length > 1 && <SelectionField label="Ride" value={selected} onChange={setSelected} options={maps.map(m => { const r = rides.find(r => r.id === m.rideId); return { id: m.rideId, label: r ? `${r.origin} → ${r.destination}` : 'Public ride' }; })} />}
          {item && <AppText variant="heading">{item.origin} → {item.destination}</AppText>}
          {pins.length ? <><MapCanvas key={selected} points={pins} waypoints /><AppText tone="muted">Public waypoints only. Lines connect pinned stops; they are not road directions or live tracking.</AppText></>
            : <InfoBanner title="Use the landmark list">The driver has not added map pins. All meeting points are listed below.</InfoBanner>}
          {selectedMap && <FormCard><AppText variant="label">Public meeting points</AppText>{selectedMap.points.map(p => <AppText key={p.id}>{p.sequence}. {p.label}{p.latitude === null ? ' · no map pin' : ''}</AppText>)}</FormCard>}
        </>}
      </Screen>;
}
