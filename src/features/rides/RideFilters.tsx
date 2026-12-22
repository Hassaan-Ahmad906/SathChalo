import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { FormCard } from '@/components/FormCard';
import { IconButton } from '@/components/IconButton';
import { SelectionField } from '@/components/SelectionField';
import { PublicPinPicker } from './PublicPinPicker';
import { emptyRideFilters, hasRideFilters, type RideFilters as Filters } from './rideRepository';

export function RideFilters({ value, onChange, disabled }: { value: Filters; onChange: (value: Filters) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const update = <K extends keyof Filters>(key: K, next: Filters[K]) => onChange({ ...value, [key]: next });
  return <>
    <View style={styles.row}><AppText variant="label" style={styles.fill}>Filters{hasRideFilters(value) ? ' · Applied' : ''}</AppText>
      <IconButton icon={SlidersHorizontal} label={open ? 'Hide filters' : 'Edit filters'} raised disabled={disabled} onPress={() => setOpen(v => !v)} /></View>
    {open && <FormCard>
      <Field surface label="Starting area" value={value.origin} maxLength={120} editable={!disabled} onChangeText={v => update('origin', v)} placeholder="Any public area" />
      <View style={styles.row}><View style={styles.fill}><Field surface label="Depart after" value={value.after} maxLength={5} editable={!disabled} onChangeText={v => update('after', v)} placeholder="00:00" keyboardType="numbers-and-punctuation" /></View>
        <View style={styles.fill}><Field surface label="Before" value={value.before} maxLength={5} editable={!disabled} onChangeText={v => update('before', v)} placeholder="End of day" keyboardType="numbers-and-punctuation" /></View></View>
      <SelectionField label="Seats available" value={value.minSeats} onChange={v => update('minSeats', v)} disabled={disabled} options={Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1), label: `${i + 1} or more` }))} />
      <Field surface label="Maximum per seat (PKR)" value={value.maxPrice} maxLength={11} editable={!disabled} onChangeText={v => update('maxPrice', v)} placeholder="Any price" keyboardType="decimal-pad" />
      <SelectionField label="Minimum driver rating" value={value.minRating} onChange={v => update('minRating', v)} disabled={disabled} options={[{ id: '', label: 'Any, including new drivers' }, ...['3', '4', '4.5', '5'].map(id => ({ id, label: `${id} stars or higher` }))]} />
      <Field surface label="Pickup within (km)" value={value.maxDistance} maxLength={6} editable={!disabled} onChangeText={v => update('maxDistance', v)} placeholder="Any distance" keyboardType="decimal-pad" />
      {!!value.maxDistance && <><Field surface label="Public pickup landmark" value={value.pickup} editable={!disabled} maxLength={120} onChangeText={pickup => onChange({ ...value, pickup, pin: null })} placeholder="Library, station or campus gate" />
        <PublicPinPicker label={value.pickup} value={value.pin} disabled={disabled} onChange={pin => update('pin', pin)} />
        <AppText tone="muted">Straight-line distance to a pinned public meeting point. Rides without pins are excluded.</AppText></>}
      <Button label="Clear filters" kind="ghost" disabled={disabled} onPress={() => onChange({ ...emptyRideFilters })} />
    </FormCard>}
  </>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, fill: { flex: 1, minWidth: 0 } });
