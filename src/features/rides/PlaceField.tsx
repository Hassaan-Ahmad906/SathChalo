import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Keyboard, Modal, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import MapPin from 'lucide-react-native/icons/map-pin';
import Search from 'lucide-react-native/icons/search';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { MapCanvas } from './MapCanvas';
import { placeLabel, type PublicPlace, type PublicPoint } from './mapConfig';
import { usePlaceLookup } from './usePlaceLookup';
import { dismissMapPickerOnState } from './mapPermission';
type Props = { label: string; value: string; point: PublicPoint | null; onChange: (label: string, point: PublicPoint | null) => void; disabled?: boolean; placeholder?: string; mapLabel?: string };
export function PlaceField({ label, value, point, onChange, disabled, placeholder, mapLabel }: Props) {
  const [open, setOpen] = useState(false), [typing, setTyping] = useState(false);
  const lookup = usePlaceLookup(), { lookup: find, cancel } = lookup;
  const close = useCallback(() => setOpen(false), []);
  useFocusEffect(useCallback(() => close, [close]));
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (dismissMapPickerOnState(state)) close(); }); return () => sub.remove(); }, [close]);
  useEffect(() => { if (!typing || value.trim().length < 3 || disabled || open) return; const timer = setTimeout(() => { void find(value); }, 650); return () => clearTimeout(timer); }, [typing, value, disabled, open, find]);
  function select(p: PublicPlace) { cancel(); setTyping(false); Keyboard.dismiss(); onChange(placeLabel(p.label), { latitude: p.latitude, longitude: p.longitude }); }
  async function submit() { const result = await find(value); if (result?.[0]) select(result[0]); }
  return <View style={{ gap: 8 }}>
    <Field surface label={label} value={value} maxLength={120} editable={!disabled} placeholder={placeholder} autoCorrect={false} returnKeyType="search"
      onChangeText={v => { cancel(); setTyping(true); onChange(v, null); }} onSubmitEditing={() => { setTyping(false); void submit(); }}
      trailing={<IconButton icon={MapPin} label={mapLabel ?? `Choose ${label.toLowerCase()} on map`} disabled={disabled} onPress={() => { cancel(); setTyping(false); setOpen(true); }} />} />
    {typing && lookup.busy && <ActivityIndicator accessibilityLabel={`Searching ${label.toLowerCase()}`} />}
    {typing && lookup.places.map((p, i) => <Button key={`${p.latitude}:${p.longitude}:${i}`} label={p.label} kind="ghost" onPress={() => select(p)} />)}
    {typing && !!lookup.notice && <AppText variant="caption" tone="muted">{lookup.notice}</AppText>}
    <Modal visible={open} animationType="slide" onRequestClose={close}>{open && <PlacePicker label={label} value={value} point={point} disabled={disabled} close={close} onChange={(text, pin) => { cancel(); setTyping(false); onChange(text, pin); close(); }} />}</Modal>
  </View>;
}
function PlacePicker({ label, value, point: initial, onChange, disabled, close }: Props & { close: () => void }) {
  const [query, setQuery] = useState(value), [point, setPoint] = useState<PublicPoint | null>(initial), [center, setCenter] = useState<PublicPoint | undefined>(initial ?? undefined);
  const [mode, setMode] = useState<'typing' | 'selected' | 'resolving' | 'naming'>(initial ? 'selected' : 'typing'), [hint, setHint] = useState('');
  const sequence = useRef(0), lookup = usePlaceLookup(), { lookup: find, cancel } = lookup;
  useEffect(() => { if (mode !== 'typing' || query.trim().length < 3) return; const timer = setTimeout(() => { void find(query); }, 650); return () => clearTimeout(timer); }, [query, mode, find]);
  function select(p: PublicPlace) { sequence.current++; cancel(); Keyboard.dismiss(); setMode('selected'); setPoint({ latitude: p.latitude, longitude: p.longitude }); setCenter(p); setQuery(placeLabel(p.label)); setHint(''); }
  async function search() { const version = ++sequence.current; setMode('selected'); const result = await find(query); if (version === sequence.current && result?.[0]) select(result[0]); }
  async function pick(pin: PublicPoint) {
    const version = ++sequence.current; cancel(); Keyboard.dismiss(); setPoint(pin); setCenter(pin); setQuery(''); setMode('resolving'); setHint('');
    const result = await find(pin);
    if (version !== sequence.current) return;
    cancel(); setQuery(result?.[0]?.label ?? ''); setMode(result?.[0] ? 'selected' : 'naming');
    if (!result?.[0]) setHint('Add a public meeting name for this pin.');
  }
  const confirm = !!point && query.trim().length >= 2 && !lookup.busy && mode !== 'resolving' && !disabled;
  return <Screen title={`Choose ${label.toLowerCase()}`} testID="screen-public-pin" onBack={close} footer={<Button label="Use this location" disabled={!confirm} onPress={() => { if (point) onChange(placeLabel(query), point); }} />}>
    <Field surface label={mode === 'naming' ? 'Public meeting name' : 'Search a place'} value={query} maxLength={120} autoCorrect={false} returnKeyType="search" editable={!disabled}
      onChangeText={v => { sequence.current++; cancel(); setQuery(v); if (mode !== 'naming') { setPoint(null); setMode('typing'); } setHint(''); }}
      onSubmitEditing={() => void search()} trailing={<IconButton icon={Search} label="Search places" disabled={disabled || query.trim().length < 3} onPress={() => void search()} />} />
    {lookup.busy && <ActivityIndicator accessibilityLabel={mode === 'resolving' ? 'Finding place name' : 'Searching places'} />}
    {mode === 'typing' && lookup.places.map((p, i) => <Button key={i} label={p.label} kind="ghost" onPress={() => select(p)} />)}
    <MapCanvas points={point ? [point] : lookup.places} center={center} onPick={p => void pick(p)} />
    <AppText variant="caption" tone="muted">Choose a search result or tap the public meeting place on the map.</AppText>
    {!!hint && <AppText tone="muted">{hint}</AppText>}
    {!!lookup.notice && <AppText variant="caption" tone="muted">{lookup.notice}</AppText>}
    <Button label="Keep landmark without a pin" kind="ghost" onPress={close} />
  </Screen>;
}
