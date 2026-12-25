import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { MapCanvas } from './MapCanvas';
import { publicMapStyle, searchPublicPlaces, type PublicPlace, type PublicPoint } from './mapConfig';
export function PublicPinPicker({ label, value, disabled, onChange, title = 'Choose public pickup', buttonLabel }: { label: string; value: PublicPoint | null; disabled?: boolean; onChange: (point: PublicPoint | null) => void; title?: string; buttonLabel?: string }) {
  const [open, setOpen] = useState(false), [point, setPoint] = useState<PublicPoint | null>(value), [center, setCenter] = useState<PublicPoint | undefined>(), [query, setQuery] = useState('');
  const [places, setPlaces] = useState<PublicPlace[]>([]), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const abort = useRef<AbortController | null>(null);
  const close = useCallback(() => { abort.current?.abort(); abort.current = null; setOpen(false); setPlaces([]); setBusy(false); setNotice(''); setQuery(''); }, []);
  useFocusEffect(useCallback(() => close, [close]));
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state !== 'active') close(); }); return () => sub.remove(); }, [close]);
  async function search() {
    if (busy || Platform.OS !== 'android') return;
    const key = process.env.EXPO_PUBLIC_MAPTILER_API_KEY; if (!key || !publicMapStyle(key)) { setNotice('Map search is unavailable. Keep the public landmark name.'); return; }
    const request = new AbortController(); abort.current?.abort(); abort.current = request; const timer = setTimeout(() => request.abort(), 10000);
    setBusy(true); setPlaces([]); setNotice('');
    try { const result = await searchPublicPlaces(query, key, request.signal); if (!request.signal.aborted) { setPlaces(result); if (!result.length) setNotice('No places found. Try the city and landmark name, or choose a pin.'); } }
    catch { if (abort.current === request) setNotice('Place search is unavailable. You can choose a public pin instead.'); }
    finally { clearTimeout(timer); if (abort.current === request) { abort.current = null; setBusy(false); } }
  }
  return <><Button label={buttonLabel ?? (value ? 'Edit public map pin' : 'Choose public map pin')} kind="secondary" disabled={disabled || label.trim().length < 2} onPress={() => { setPoint(value); setCenter(value ?? undefined); setOpen(true); }} />
    {value && <Button label="Remove map pin" kind="ghost" disabled={disabled} onPress={() => onChange(null)} />}
    <Modal visible={open} animationType="slide" onRequestClose={close}>
      <Screen title={title} testID="screen-public-pin" onBack={close} footer={<Button label="Use this public pin" disabled={!point || disabled} onPress={() => { if (point) onChange(point); close(); }} />}>
        <AppText variant="heading">{label}</AppText><AppText tone="muted">Choose a public meeting place. Keep your home address private.</AppText>
        {Platform.OS === 'android' && <><Field surface label="Find a public landmark or city" value={query} onChangeText={setQuery} maxLength={120} placeholder="For example, Lahore Railway Station" editable={!busy} />
          <Button label={busy ? 'Searching places…' : 'Search places'} kind="secondary" disabled={busy || query.trim().length < 2} onPress={() => void search()} />
          {places.map((place, i) => <Button key={i} label={place.label} kind="ghost" onPress={() => { setPoint({ latitude: Number(place.latitude.toFixed(6)), longitude: Number(place.longitude.toFixed(6)) }); setCenter(place); setPlaces([]); }} />)}</>}
        {open && <MapCanvas points={point ? [point] : []} center={center} onPick={setPoint} />}
        {!!notice && <AppText accessibilityRole="alert" tone="muted">{notice}</AppText>}
        {point ? <AppText tone="brandDark">Public pin selected. Confirm that it matches the landmark above.</AppText> : Platform.OS === 'android' && <AppText tone="muted">Move and zoom the map, then tap the meeting place.</AppText>}
        {(!point || Platform.OS !== 'android') && <Button label="Keep landmark without a pin" kind="ghost" onPress={close} />}
      </Screen>
    </Modal></>;
}
