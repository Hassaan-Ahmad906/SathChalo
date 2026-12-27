import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { uuid } from 'expo';
import type { SupabaseClient } from '@supabase/supabase-js';
import MapPin from 'lucide-react-native/icons/map-pin';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import UserRound from 'lucide-react-native/icons/user-round';
import Car from 'lucide-react-native/icons/car';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Field } from '@/components/Field';
import { DateField } from '@/components/DateField';
import { pakistanCalendarISO } from '@/components/calendarDates';
import { FormCard } from '@/components/FormCard';
import { InfoBanner } from '@/components/InfoBanner';
import { Screen } from '@/components/Screen';
import { SelectionField } from '@/components/SelectionField';
import { useAuth } from '@/features/auth/AuthProvider';
import { useApprovalClock } from '@/features/portal/useApprovalClock';
import { useTheme } from '@/theme/ThemeProvider';
import { useRideTask } from './useRideTask';
import { RecentCommute } from './RecentCommute';
import { CommuteInsights } from './CommuteInsightsCard';
import { freshRouteDistance, sortCommutes, type CommuteOrder } from './commuteInsights';
import { FuelAssumptions, FuelCalculator } from './FuelCalculator';
import type { FuelEstimate } from './fuelEstimate';
import { PlaceField } from './PlaceField';
import { RideMapPreview } from './RideMapPreview';
import { RideFilters } from './RideFilters';
import { RoadRouteMap, type RouteCache } from './RoadRouteMap';
import type { PublicPoint } from './mapConfig';
import { matchingMapIds } from './mapDiscovery';
import type { RoutingMode } from './roadRouting';
import { LiveTripMap } from './LiveTripMap';
import { actOnRide, departureISO, displayDeparture, displayPKR, eligibleVehicles, getRide, listTrips, pakistanDate,
  publishErrors, publishRide, resolveOperation, RideError, getDiscoveryMaps, searchRides, findRecommendedRides, findFilteredRides, emptyRideFilters, hasRideFilters, matchReasonText, type RideFilters as Filters, type MatchPreferences, type MatchedRide, type Action, type Booking, type PublishDraft, type Ride, type RideDetail, type Trip, type Vehicle } from './rideRepository';
type Props = { client: SupabaseClient; accountId: string };
const statuses: Record<string, string> = { open: 'Open ride', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled', expired: 'Expired',
  pending: 'Awaiting driver', confirmed: 'Seat confirmed', rejected: 'Not accepted', no_show: 'Not travelled' };
function Gate({ children }: { children: (props: Props) => ReactNode }) {
  const { client, account, ready } = useAuth();
  if (!ready) return <Screen title="Your commute"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!client || !account) return <Redirect href="/sign-in" />;
  return <View key={account.id} style={styles.fill}>{children({ client, accountId: account.id })}</View>;
}
export function FindRideScreen() { return <Gate>{props => <FindRide {...props} />}</Gate>; }
export function OfferRideScreen() { return <Gate>{props => <OfferRide {...props} />}</Gate>; }
export function MyTripsScreen() { return <Gate>{props => <MyTrips {...props} />}</Gate>; }
export function RideDetailScreen() { const params = useLocalSearchParams<{ id: string; booking?: string }>(); return <Gate>{props => <Detail key={params.id} {...props} rideId={params.id} selectedBooking={params.booking} />}</Gate>; }
function Status({ value }: { value: string }) {
  const { colors } = useTheme(); return <View style={[styles.badge, { backgroundColor: colors.tint }]}><AppText variant="label" tone="brandDark">{statuses[value] ?? value}</AppText></View>;
}
function TripLink({ label, title, onPress, children }: { label: string; title: string; onPress: () => void; children: ReactNode }) {
  const { colors } = useTheme(); return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
    <FormCard><View style={styles.section}><View style={styles.row}><AppText variant="heading" style={styles.fill}>{title}</AppText><View style={styles.chevron}><ChevronRight size={24} color={colors.brandDark} aria-hidden /></View></View>{children}</View></FormCard>
  </Pressable>;
}
function MetadataRow({ icon: Icon, title, detail }: { icon: LucideIcon; title: string; detail?: string }) {
  const { colors } = useTheme(); return <FormCard><View style={styles.row}><View style={styles.chevron}><Icon size={24} color={colors.brandDark} aria-hidden /></View>
    <View style={[styles.fill, styles.section]}><AppText variant="label">{title}</AppText>{!!detail && <AppText tone="muted">{detail}</AppText>}</View></View></FormCard>;
}
function RouteSummary({ origin, destination, departureAt, contribution }: Pick<Ride, 'origin' | 'destination' | 'departureAt' | 'contribution'>) {
  return <FormCard><AppText variant="heading">{origin} → {destination}</AppText><AppText tone="muted">{displayDeparture(departureAt)}</AppText><AppText variant="heading" tone="brandDark">{displayPKR(contribution)} <AppText tone="muted">per seat</AppText></AppText></FormCard>;
}
function DateChoice({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  return <><View style={styles.row}><View style={styles.fill}><Button label="Today" kind="secondary" disabled={disabled} onPress={() => onChange(pakistanDate())} /></View><View style={styles.fill}><Button label="Tomorrow" kind="secondary" disabled={disabled} onPress={() => onChange(pakistanDate(Date.now() + 86400000))} /></View></View>
    <DateField label="Date (DD/MM/YYYY)" value={value} onChange={onChange} min={pakistanCalendarISO()} disabled={disabled} /></>;
}
function FindRide({ client, accountId }: Props) {
  const router = useRouter();
  const [showMap, setShowMap] = useState(true), [origin, setOrigin] = useState(''), [from, setFrom] = useState<PublicPoint | null>(null), [to, setTo] = useState<PublicPoint | null>(null);
  const [day, setDay] = useState(pakistanDate), [destination, setDestination] = useState(''), [filters, setFilters] = useState<Filters>({ ...emptyRideFilters }), [filter, setFilter] = useState<{ day: string; destination: string; from: PublicPoint | null; to: PublicPoint | null; preferences: MatchPreferences | null; filters: Filters } | null>(null);
  const [preferences, setPreferences] = useState<MatchPreferences>({ pickup: '', time: '', budget: '' }), [more, setMore] = useState(false), [why, setWhy] = useState(false), [fallback, setFallback] = useState(false);
  const [order, setOrder] = useState<CommuteOrder>('recommended');
  const [rides, setRides] = useState<MatchedRide[] | null>(null); const clear = useCallback(() => { setRides(null); setFallback(false); }, []), task = useRideTask(clear), { run, revision } = task;
  useEffect(() => { if (!filter) return; void run(async (signal, current) => {
    if (current()) { setRides(null); setFallback(false); }
    const result = hasRideFilters(filter.filters) ? await findFilteredRides(client, accountId, filter.day, filter.destination, filter.preferences, filter.filters, signal)
      : filter.preferences ? await findRecommendedRides(client, accountId, filter.day, filter.destination, filter.preferences, signal)
      : { rides: await searchRides(client, accountId, filter.day, filter.destination, signal), fallback: false };
    let found = result.rides;
    if (found.length && (filter.from || filter.to)) {
      const maps = await getDiscoveryMaps(client, accountId, filter.day, filter.destination, found.map(ride => ride.id), signal);
      const matches = matchingMapIds(maps, filter.from, filter.to, Number(filter.filters.maxDistance) || 5);
      found = found.filter(ride => matches.has(ride.id));
    }
    if (current()) { setRides(found); setFallback(result.fallback); }
  }); }, [client, accountId, filter, revision, run]);
  return <Screen testID="screen-find-rides" title={filter ? 'Available rides' : 'Find a ride'} onBack={() => filter ? (setFilter(null), setRides(null)) : router.dismissTo('/home')}
    footer={<Button label={task.busy ? 'Finding rides...' : filter ? 'Update results' : 'Show available rides'} disabled={task.busy} onPress={() => setFilter({ day, destination: to ? '' : destination, from, to, filters: { ...filters, ...(from ? { pickup: origin, pin: from } : {}) }, preferences: from ? { ...preferences, pickup: origin, pin: from } : more && (!!preferences.pin || [preferences.pickup, preferences.time, preferences.budget].some(v => v.trim())) ? { ...preferences } : null })} />}>
    {!filter ? <><RecentCommute client={client} who={accountId} onUse={suggestion => { setOrigin(suggestion.origin); setFrom(null); setDestination(suggestion.destination); setTo(null); setPreferences(p => ({ ...p, time: suggestion.time })); setMore(true); }} /><PlaceField label="Starting from" value={origin} point={from} disabled={task.busy} onChange={(text, point) => { setOrigin(text); setFrom(point); }} />
    <PlaceField label="Going to" value={destination} point={to} disabled={task.busy} onChange={(text, point) => { setDestination(text); setTo(point); }} placeholder="Campus or public destination" />
    {from && to && <RoadRouteMap client={client} accountId={accountId} points={[from, to]} />}
    <DateChoice value={day} onChange={setDay} disabled={task.busy} />
    <RideFilters value={filters} onChange={setFilters} disabled={task.busy} />
    <Button label={more ? 'Hide ride preferences' : 'Ride preferences'} kind="secondary" disabled={task.busy} onPress={() => setMore(v => !v)} />
    {more && <FormCard><PlaceField label="Preferred public pickup" value={preferences.pickup} point={preferences.pin ?? null} disabled={task.busy} onChange={(pickup, pin) => setPreferences(p => ({ ...p, pickup, pin }))} placeholder="Library, station or campus gate" />
      <Field surface label="Preferred time (24-hour)" value={preferences.time} onChangeText={time => setPreferences(p => ({ ...p, time }))} maxLength={5} placeholder="Optional, e.g. 08:00" keyboardType="numbers-and-punctuation" />
      <Field surface label="Preferred budget per seat (PKR)" value={preferences.budget} onChangeText={budget => setPreferences(p => ({ ...p, budget }))} maxLength={11} placeholder="Optional" keyboardType="decimal-pad" /></FormCard>}</>
      : <><AppText tone="muted">{destination.trim() || 'All public destinations'}{filter.from || filter.to ? ' ? within ' + (Number(filter.filters.maxDistance) || 5) + ' km of public pins (straight-line)' : ''} · {day}{hasRideFilters(filter.filters) ? ' · Filtered' : ''}</AppText><Button label="Change search" kind="secondary" disabled={task.busy} onPress={() => { setFilter(null); setRides(null); }} /></>}
    {!!task.notice && <AppText accessibilityRole="alert" tone="red">{task.notice}</AppText>}
    {!!task.notice && <Button label="View approval requests" kind="secondary" onPress={() => router.push('/requests')} />}
    {rides?.length === 0 && <InfoBanner title="No rides found">Try another date, public destination or fewer filters.</InfoBanner>}
    {!!rides?.length && <><CommuteInsights rides={rides} /><SelectionField label="Sort rides" value={order} onChange={value => setOrder(value as CommuteOrder)} options={[{ id: 'recommended', label: rides.some(ride => ride.match) ? 'Best matches' : 'Original order' }, { id: 'departure', label: 'Earliest departure' }, { id: 'contribution', label: 'Lowest contribution' }]} /></>}
    {!!rides?.length && filter && <><View style={styles.row}><View style={styles.fill}><Button label="Map and rides" kind={showMap ? 'primary' : 'secondary'} onPress={() => setShowMap(true)} /></View><View style={styles.fill}><Button label="List only" kind={showMap ? 'secondary' : 'primary'} onPress={() => setShowMap(false)} /></View></View>{showMap && <RideMapPreview client={client} accountId={accountId} rides={rides} search={filter} onOpenRide={id => router.push({ pathname: '/rides/[id]', params: { id } })} />}</>}
    {fallback && <InfoBanner title="Showing available rides">Recommendations are temporarily unavailable.</InfoBanner>}
    {!!rides?.length && rides.some(r => r.match) && <><Button label={why ? 'Hide match explanation' : 'How matches work'} kind="ghost" onPress={() => setWhy(v => !v)} />
      {why && <FormCard><AppText variant="heading">Your commute preferences</AppText><AppText>Public pickup 45%, departure time 30%, budget 15% and rating 10%. Without a budget, the remaining weights increase proportionally.</AppText>
        <AppText>Public pins use straight-line proximity, not road distance. Without pins, pickup names are compared as words. Ratings use eligible completed trips; new drivers use a neutral value. Missing preferences use neutral values.</AppText><AppText>Match points describe preference fit. They do not measure safety.</AppText></FormCard>}</>}
    {sortCommutes(rides ?? [], order).map(ride => <TripLink key={ride.id} label={`View ride from ${ride.origin}`} title={`${ride.origin} → ${ride.destination}`} onPress={() => router.push({ pathname: '/rides/[id]', params: { id: ride.id } })}><AppText>{displayDeparture(ride.departureAt)}</AppText>
      <AppText tone="muted">{ride.driverName} · {ride.vehicle.model}</AppText><AppText variant="label" tone="brandDark">{displayPKR(ride.contribution)} · {ride.seatsRemaining} {ride.seatsRemaining === 1 ? 'seat' : 'seats'} available</AppText>
      {ride.match && <><AppText variant="label" tone="brandDark">Match · {ride.match.score}/100</AppText>{ride.match.reasons.filter(reason => reason !== 'neutral_rating').slice(0, 2).map(reason => <AppText key={reason} variant="caption" tone="brandDark">{matchReasonText[reason]}</AppText>)}</>}
    </TripLink>)}
    <Button label="My trips" kind="ghost" onPress={() => router.push('/rides/trips')} />
  </Screen>;
}
function OfferRide({ client, accountId }: Props) {
  const router = useRouter(); const [vehicles, setVehicles] = useState<Vehicle[] | null>(null), [step, setStep] = useState(0), [consent, setConsent] = useState(false), [error, setError] = useState('');
  const [draft, setDraft] = useState<PublishDraft & { originPin: PublicPoint | null; destinationPin: PublicPoint | null; routeMode: RoutingMode }>(() => ({ vehicleId: '', origin: '', destination: '', date: pakistanDate(Date.now() + 86400000), time: '08:00', seats: '1', contribution: '', pickups: [''], originPin: null, destinationPin: null, routeMode: 'fastest' }));
  const [estimate, setEstimate] = useState<FuelEstimate | null>(null), [routeCache] = useState<RouteCache>(() => new Map());
  const routePins = { origin: draft.originPin, destination: draft.destinationPin }, routeMode = draft.routeMode;
  const clear = useCallback(() => { setVehicles(null); setConsent(false); }, []), task = useRideTask(clear), { run, revision } = task;
  useEffect(() => { void run(async (signal, current) => { if (current()) { setVehicles(null); setConsent(false); } const result = await eligibleVehicles(client, accountId, signal); if (current()) setVehicles(result); }); }, [client, accountId, revision, run]);
  const vehicle = vehicles?.find(v => v.id === draft.vehicleId), blocked = task.busy || !!task.uncertain;
  function update<K extends keyof PublishDraft>(key: K, value: PublishDraft[K]) { setDraft(previous => ({ ...previous, [key]: value, ...(key === 'pickups' ? { pins: (value as string[]).map(label => { const index = previous.pickups.indexOf(label); return index >= 0 ? previous.pins?.[index] ?? null : null; }) } : {}) })); setError(''); setConsent(false); if (['vehicleId', 'origin', 'destination', 'seats', 'pickups', 'pins'].includes(key)) setEstimate(null); }
  function setRoutePlace(which: 'origin' | 'destination', text: string, point: PublicPoint | null) {
    setDraft(old => { const from = which === 'origin' ? point : old.originPin, to = which === 'destination' ? point : old.destinationPin; return { ...old, [which]: text, originPin: from, destinationPin: to, routePlan: from && to ? { origin: from, destination: to, mode: old.routeMode } : null }; });
    setConsent(false); setError(''); setEstimate(null);
  }
  function setMode(mode: RoutingMode) { setEstimate(null); setDraft(old => ({ ...old, routeMode: mode, routePlan: old.routePlan ? { ...old.routePlan, mode } : null })); setConsent(false); }
  function setPickup(index: number, text: string, point: PublicPoint | null) { setDraft(old => ({ ...old, pickups: old.pickups.map((p, i) => i === index ? text : p), pins: old.pickups.map((_, i) => i === index ? point : old.pins?.[i] ?? null) })); setConsent(false); setError(''); setEstimate(null); }
  const routePoints = [...(routePins.origin ? [routePins.origin] : []), ...(draft.pins?.filter((p): p is PublicPoint => p !== null) ?? []), ...(routePins.destination ? [routePins.destination] : [])];
  const getRouteDistance = () => routePins.origin && routePins.destination && draft.pickups.every((_, i) => draft.pins?.[i]) ? freshRouteDistance(routeCache, accountId, routePoints, routeMode) : null;
  const check = () => publishErrors(draft, vehicle?.capacity ?? 0);
  function next() {
    const issue = step === 0 ? (!vehicle || draft.origin.trim().length < 2 || draft.destination.trim().length < 2 || draft.origin.trim().toLowerCase() === draft.destination.trim().toLowerCase() ? 'Choose your vehicle and two different public areas.' : null)
      : step === 1 ? (draft.pickups.some(p => p.trim().length < 2) || new Set(draft.pickups.map(p => p.trim().toLowerCase())).size !== draft.pickups.length ? 'Choose distinct public meeting landmarks.' : null) : check();
    if (step === 0 && Boolean(routePins.origin) !== Boolean(routePins.destination)) { setError('Choose both route pins, or remove the selected pin to use landmark names.'); return; }
    if (issue) setError(issue); else { setError(''); setStep(value => value + 1); }
  }
  async function reconcile() { if (!task.uncertain) return; const operation = task.uncertain; await task.run(async (signal, current) => {
    const id = await resolveOperation(client, accountId, operation, signal); if (!current()) return;
    if (!id) throw new RideError('The result is still unconfirmed. Check My trips before publishing again.'); task.reconciled(); router.replace({ pathname: '/rides/[id]', params: { id } });
  }); }
  function publish() {
    const issue = check(); if (issue || !consent || !vehicle) { setError(issue ?? 'Confirm the details before publishing.'); return; }
    const operation = { id: uuid.v4(), kind: 'publication' as const };
    void task.run(async (signal, current) => { const id = await publishRide(client, accountId, operation.id, draft, vehicle.capacity, signal); if (current()) router.replace({ pathname: '/rides/[id]', params: { id } }); }, operation);
  }
  const available = !!vehicles?.length;
  return <Screen testID="screen-offer-ride" title={['Where are you heading?', 'Public meeting points', 'When & how many?', 'Ready to share?'][step] ?? 'Offer a ride'}
    onBack={() => { if (!task.busy) { if (step && !task.uncertain) setStep(v => v - 1); else router.dismissTo('/home'); } }}
    footer={task.uncertain ? <><Button label="Check publication status" disabled={task.busy} onPress={() => void reconcile()} /><Button label="My trips" kind="secondary" onPress={() => router.push('/rides/trips')} /></>
      : available ? <Button label={task.busy ? 'Please wait...' : step === 3 ? 'Publish ride' : 'Continue'} disabled={blocked || (step === 3 && !consent)} onPress={step === 3 ? publish : next} /> : undefined}>
    {task.busy && <ActivityIndicator accessibilityLabel="Loading your ride" />}
    {vehicles?.length === 0 && <><InfoBanner title="Driver approval needed">Apply with your driving licence and vehicle, or check your existing application.</InfoBanner><Button label="View driver application" onPress={() => router.push('/driver')} /><Button label="My trips" kind="secondary" onPress={() => router.push('/rides/trips')} /></>}
    {available && <><AppText tone="muted">Step {step + 1} of 4</AppText>
      {step === 0 && <><SelectionField label="Vehicle" value={draft.vehicleId} onChange={v => update('vehicleId', v)} disabled={blocked} options={vehicles!.map(v => ({ id: v.id, label: `${v.model} · ${v.color}` }))} />
        <PlaceField label="From (public area)" value={draft.origin} point={routePins.origin} disabled={blocked} mapLabel="Choose start on map" onChange={(text, pin) => setRoutePlace('origin', text, pin)} />
        <PlaceField label="To (public destination)" value={draft.destination} point={routePins.destination} disabled={blocked} mapLabel="Choose destination on map" onChange={(text, pin) => setRoutePlace('destination', text, pin)} />
        <RoadRouteMap cache={routeCache} client={client} accountId={accountId} points={routePoints} mode={routeMode} onMode={setMode} />
        <AppText tone="muted">Use public areas and landmarks. Keep your home address private.</AppText></>}
      {step === 1 && <>{draft.pickups.map((value, index) => <View key={index} style={styles.section}><PlaceField label={`Public meeting point ${index + 1}`} value={value} point={draft.pins?.[index] ?? null} disabled={blocked} onChange={(text, pin) => setPickup(index, text, pin)} />
        {draft.pickups.length > 1 && <Button label={`Remove meeting point ${index + 1}`} kind="ghost" disabled={blocked} onPress={() => update('pickups', draft.pickups.filter((_, i) => i !== index))} />}</View>)}
        {draft.pickups.length < 8 && <Button label="Add meeting point" kind="secondary" disabled={blocked} onPress={() => update('pickups', [...draft.pickups, ''])} />}
        <RoadRouteMap cache={routeCache} client={client} accountId={accountId} points={routePoints} mode={routeMode} onMode={setMode} />
        <InfoBanner title="Public landmarks">Choose a safe, easy-to-find meeting place along your commute.</InfoBanner></>}
      {step === 2 && <><DateChoice value={draft.date} onChange={v => update('date', v)} disabled={blocked} /><Field surface label="Departure time (24-hour)" placeholder="08:00" value={draft.time} onChangeText={v => update('time', v)} maxLength={5} editable={!blocked} keyboardType="numbers-and-punctuation" />
        <SelectionField label="Passenger seats" value={draft.seats} onChange={v => update('seats', v)} disabled={blocked} options={Array.from({ length: vehicle?.capacity ?? 0 }, (_, i) => ({ id: String(i + 1), label: `${i + 1} ${i === 0 ? 'passenger' : 'passengers'}` }))} />
        <Field surface label="Contribution per seat (PKR)" value={draft.contribution} onChangeText={v => update('contribution', v)} keyboardType="decimal-pad" placeholder="0 for a free ride" editable={!blocked} maxLength={11} />
        <FuelCalculator getRouteDistance={getRouteDistance} maximumOccupants={Math.min(vehicle?.capacity ?? 1, Number(draft.seats)) + 1} previous={estimate} disabled={blocked} onApply={value => { update('contribution', value.perPersonPkr.toFixed(2)); setEstimate(value); }} />
        <AppText tone="muted">Pakistan time. The driver is not counted as a passenger seat.</AppText></>}
      {step === 3 && <><RouteSummary origin={draft.origin} destination={draft.destination} departureAt={departureISO(draft.date, draft.time) ?? ''} contribution={Number(draft.contribution)} />
        <RoadRouteMap cache={routeCache} client={client} accountId={accountId} points={routePoints} mode={routeMode} />
        <FormCard><AppText variant="label">{vehicle?.model} · {draft.seats} passenger seats</AppText>{draft.pickups.map((point, i) => <AppText key={i}>{i + 1}. {point}{draft.pins?.[i] ? ' · public map pin' : ''}</AppText>)}</FormCard>
        {estimate && <FuelAssumptions estimate={estimate} />}
        <AppText tone="muted">The contribution is agreed before booking. Payment is outside the app. Changing the route, time or price requires cancellation and a new ride.</AppText>
        <Checkbox label="I confirm the public meeting points and ride details" checked={consent} onChange={setConsent} disabled={blocked} /></>}
    </>}
    {!!error && <AppText accessibilityRole="alert" tone="red">{error}</AppText>}{!!task.notice && <AppText accessibilityRole="alert" tone="red">{task.notice}</AppText>}
    {!available && !!task.notice && <Button label="Refresh eligibility" kind="secondary" disabled={task.busy} onPress={task.refresh} />}
  </Screen>;
}
function MyTrips({ client, accountId }: Props) {
  const router = useRouter(); const [history, setHistory] = useState(false), [trips, setTrips] = useState<Trip[] | null>(null);
  const clear = useCallback(() => setTrips(null), []), task = useRideTask(clear), { run, revision } = task;
  useEffect(() => { void run(async (signal, current) => { if (current()) setTrips(null); const result = await listTrips(client, accountId, history, signal); if (current()) setTrips(result); }); }, [client, accountId, history, revision, run]);
  return <Screen title="My trips" testID="screen-my-trips" onBack={() => router.dismissTo('/home')} footer={<Button label={task.busy ? 'Refreshing trips...' : 'Refresh trips'} disabled={task.busy} kind="secondary" onPress={task.refresh} />}>
    <View style={styles.row}><View style={styles.fill}><Button label="Upcoming" kind={history ? 'secondary' : 'primary'} disabled={task.busy} onPress={() => { setTrips(null); setHistory(false); }} /></View><View style={styles.fill}><Button label="History" kind={history ? 'primary' : 'secondary'} disabled={task.busy} onPress={() => { setTrips(null); setHistory(true); }} /></View></View>
    {!!task.notice && <AppText accessibilityRole="alert" tone="red">{task.notice}</AppText>}
    {trips?.length === 0 && <InfoBanner title={history ? 'No previous trips' : 'No upcoming trips'}>{history ? 'Completed and closed bookings appear here.' : 'Find a seat or share your commute.'}</InfoBanner>}
    {trips?.map(item => <TripLink key={item.bookingId ?? item.rideId} label={`Open trip from ${item.origin}`} title={`${item.origin} → ${item.destination}`} onPress={() => router.push({ pathname: '/rides/[id]', params: { id: item.rideId, ...(item.bookingId ? { booking: item.bookingId } : {}) } })}><Status value={item.bookingStatus ?? item.rideStatus} />
      <AppText>{displayDeparture(item.departureAt)}</AppText><AppText tone="muted">{item.role === 'driver' ? 'You are driving' : 'Passenger'} · {displayPKR(item.contribution)}</AppText>
    </TripLink>)}
    <Button label="Find a ride" kind="ghost" onPress={() => router.push('/rides')} /><Button label="Offer a ride" kind="ghost" onPress={() => router.push('/rides/offer')} />
  </Screen>;
}
type Confirmation = { action: Action; bookingId: string | null; label: string };
function Detail({ client, accountId, rideId, selectedBooking }: Props & { rideId: string; selectedBooking?: string }) {
  const router = useRouter(), { colors } = useTheme(); const [ride, setRide] = useState<RideDetail | null>(null), [pickup, setPickup] = useState(''), [choosing, setChoosing] = useState(false), [confirmation, setConfirmation] = useState<Confirmation | null>(null), [acknowledged, setAcknowledged] = useState(false);
  const clear = useCallback(() => { setRide(null); setConfirmation(null); setChoosing(false); setAcknowledged(false); }, []), task = useRideTask(clear), { run, revision } = task;
  useEffect(() => { void run(async (signal, current) => { if (current()) { setRide(null); setConfirmation(null); setAcknowledged(false); } const data = await getRide(client, accountId, rideId, signal); if (current()) setRide(data); }); }, [client, accountId, rideId, revision, run]);
  const clock = useApprovalClock(ride?.departureAt ?? null);
  const ownBooking = ride?.role === 'passenger' ? ride.bookings.find(b => b.id === selectedBooking) ?? ride.bookings.find(b => ['pending', 'confirmed'].includes(b.status)) ?? ride.bookings[0] : undefined;
  const canRequest = ride?.role !== 'driver' && ride?.status === 'open' && ride.seatsRemaining > 0 && !ride.bookings.some(b => ['pending', 'confirmed'].includes(b.status)) && Date.parse(ride.departureAt) > clock;
  const blocked = task.busy || !!task.uncertain;
  function ask(action: Action, label: string, bookingId: string | null = null) { setAcknowledged(false); setConfirmation({ action, label, bookingId }); }
  function confirm() {
    if (!confirmation || !acknowledged || !ride || blocked) return;
    const selected = confirmation, operation = { id: uuid.v4(), kind: ['request', 'accept', 'reject', 'cancel_booking'].includes(selected.action) ? 'booking' as const : 'trip' as const };
    void task.run(async (signal, current) => { await actOnRide(client, accountId, operation.id, selected.action, ride.id, selected.bookingId, pickup, signal); if (current()) { setConfirmation(null); setChoosing(false); setAcknowledged(false); setRide(null); } }, operation);
  }
  async function reconcile() {
    if (!task.uncertain) return; const operation = task.uncertain;
    await task.run(async (signal, current) => { const id = await resolveOperation(client, accountId, operation, signal); if (!current()) return;
      if (!id) throw new RideError('The result is still unconfirmed. Refresh My trips before trying again.'); if (id !== rideId) throw new RideError('Open My trips to check the latest request.'); task.reconciled();
    });
  }
  const footer = task.uncertain ? <><Button label="Check latest status" disabled={task.busy} onPress={() => void reconcile()} /><Button label="My trips" kind="secondary" onPress={() => router.push('/rides/trips')} /></>
    : confirmation ? <><Button label={task.busy ? 'Saving...' : confirmation.label} disabled={blocked || !acknowledged} onPress={confirm} /><Button label="Keep reviewing" kind="secondary" disabled={blocked} onPress={() => setConfirmation(null)} /></>
      : canRequest ? choosing ? <Button label="Review seat request" disabled={blocked || !pickup} onPress={() => ask('request', 'Send seat request')} />
        : <Button label="Choose public pickup" disabled={blocked} onPress={() => setChoosing(true)} />
        : ride?.role === 'driver' && ride.status === 'open' ? <Button label="Start trip" disabled={blocked} onPress={() => ask('start', 'Confirm trip start')} />
          : ride?.role === 'driver' && ride.status === 'in_progress' ? <Button label="Complete trip" disabled={blocked} onPress={() => ask('complete', 'Confirm trip completion')} />
            : <Button label="Refresh status" kind="secondary" disabled={task.busy} onPress={task.refresh} />;
  return <Screen testID="screen-ride-detail" title={confirmation ? 'Review your action' : choosing && canRequest ? 'Choose your pickup' : ride?.status === 'in_progress' ? 'Trip in progress' : 'Your trip'} onBack={() => { if (!task.busy) { if (confirmation) setConfirmation(null); else if (choosing) setChoosing(false); else if (router.canGoBack()) router.back(); else router.replace('/rides/trips'); } }} footer={footer}>
    {task.busy && <ActivityIndicator accessibilityLabel="Loading trip details" />}
    {ride && <><Status value={ownBooking?.status ?? ride.status} /><RouteSummary {...ride} />
      {confirmation ? <><InfoBanner title={confirmation.label}>{confirmation.action === 'request' ? 'Your request does not reserve a seat. The driver must accept it.' : confirmation.action === 'start' ? 'Start only when confirmed passengers have boarded. Pull over before using the app.'
        : confirmation.action === 'complete' ? 'Finish only after the journey ends and you are safely parked.' : confirmation.action === 'cancel_ride' ? 'All pending and confirmed bookings will be cancelled. Passengers will receive an in-app record.'
          : confirmation.action === 'accept' ? 'One available seat will be confirmed at the agreed contribution.' : 'Check this action before continuing.'}</InfoBanner>
        {confirmation.action === 'request' && <FormCard><AppText variant="label">{ride.pickupPoints.find(p => p.id === pickup)?.label}</AppText><AppText>{displayPKR(ride.contribution)} per seat · payment outside the app</AppText></FormCard>}
        <Checkbox label={confirmation.action === 'complete' ? 'The journey has ended and I am safely parked' : confirmation.action === 'start' ? 'Confirmed passengers have boarded and it is safe to start' : 'I confirm this action and the agreed details'} checked={acknowledged} onChange={setAcknowledged} disabled={blocked} /></>
        : choosing && canRequest ? <><SelectionField label="Public pickup" value={pickup} options={ride.pickupPoints.map(p => ({ id: p.id, label: p.label }))} onChange={setPickup} disabled={blocked} /><AppText tone="muted">Meet at the public landmark you agree with the driver. Your home address stays private.</AppText></>
        : <><MetadataRow icon={UserRound} title={ride.driverName} /><MetadataRow icon={Car} title={ride.vehicle.model} detail={`${ride.vehicle.color} · ${ride.seatsRemaining} of ${ride.seatsTotal} passenger seats available`} />
          {ride.status === 'in_progress' && <InfoBanner title="Focus on the road">Drivers should use the app only when safely parked.</InfoBanner>}
          <FormCard><View style={styles.row}><MapPin size={24} color={colors.brandDark} aria-hidden /><AppText variant="label">Public meeting points</AppText></View>{ride.pickupPoints.map(p => <AppText key={p.id}>{p.sequence}. {p.label}</AppText>)}</FormCard>
          {ride.status !== 'in_progress' && <RideMapPreview client={client} accountId={accountId} rides={[ride]} />}
          {ownBooking && <FormCard><Status value={ownBooking.status} /><AppText>{ride.pickupPoints.find(p => p.id === ownBooking.pickupId)?.label}</AppText><AppText>{displayPKR(ownBooking.agreedContribution)} agreed per seat</AppText>
            <Button label="Message driver" kind="secondary" onPress={() => router.push({ pathname: '/chat/[booking]', params: { booking: ownBooking.id } })} />
            <Button label="Trip feedback" kind="ghost" onPress={() => router.push({ pathname: '/feedback/[booking]', params: { booking: ownBooking.id } })} />
            {ride.status === 'open' && (ownBooking.status === 'pending' || (ownBooking.status === 'confirmed' && Date.parse(ride.departureAt) > clock)) && <Button label="Cancel my request" kind="secondary" disabled={blocked} onPress={() => ask('cancel_booking', 'Confirm booking cancellation', ownBooking.id)} />}</FormCard>}
          {ride.role === 'driver' && ride.status === 'open' && <>{ride.bookings.filter(b => ['pending', 'confirmed'].includes(b.status)).map(b => <RequestCard key={b.id} booking={b} ride={ride} disabled={blocked} ask={ask} />)}
            <Button label="Cancel this ride" kind="secondary" disabled={blocked} onPress={() => ask('cancel_ride', 'Confirm ride cancellation')} /></>}
          {ride.role === 'driver' && ['completed', 'cancelled', 'expired'].includes(ride.status) && ride.bookings.map(b => <FormCard key={b.id}><AppText variant="label">{b.displayName}</AppText>{b.status !== ride.status && <Status value={b.status} />}
            <Button label={`Feedback for ${b.displayName}`} kind="secondary" onPress={() => router.push({ pathname: '/feedback/[booking]', params: { booking: b.id } })} /></FormCard>)}
        </>}
    </>}
    <LiveTripMap ended={!!ride && ['completed', 'cancelled', 'expired'].includes(ride.status)} started={ride?.status === 'in_progress' && (ride.role === 'driver' || ownBooking?.status === 'confirmed')} client={client} accountId={accountId} rideId={rideId} available={!!ride && ['open', 'in_progress'].includes(ride.status) && (ride.role === 'driver' ? ride.bookings.some(b => b.status === 'confirmed') : ownBooking?.status === 'confirmed')} />
    {!!task.notice && <AppText accessibilityRole="alert" tone="red">{task.notice}</AppText>}
  </Screen>;
}
function RequestCard({ booking, ride, disabled, ask }: { booking: Booking; ride: RideDetail; disabled: boolean; ask: (action: Action, label: string, id: string) => void }) {
  const router = useRouter();
  return <FormCard><AppText variant="label">{booking.displayName}</AppText><Status value={booking.status} /><AppText tone="muted">{ride.pickupPoints.find(p => p.id === booking.pickupId)?.label}</AppText>
    <Button label="Message passenger" kind="secondary" disabled={disabled} onPress={() => router.push({ pathname: '/chat/[booking]', params: { booking: booking.id } })} />
    <Button label="Trip feedback" kind="ghost" disabled={disabled} onPress={() => router.push({ pathname: '/feedback/[booking]', params: { booking: booking.id } })} />
    <AppText>{displayPKR(booking.agreedContribution)} agreed per seat</AppText>{booking.status === 'pending' && <><Button label={`Accept ${booking.displayName}`} disabled={disabled || ride.seatsRemaining === 0} onPress={() => ask('accept', 'Confirm seat acceptance', booking.id)} />
      <Button label={`Decline ${booking.displayName}`} kind="secondary" disabled={disabled} onPress={() => ask('reject', 'Confirm request decline', booking.id)} /></>}
  </FormCard>;
}
const styles = StyleSheet.create({ fill: { flex: 1 }, row: { flexDirection: 'row', gap: 12, alignItems: 'center' }, section: { gap: 12 }, badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }, chevron: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, pressed: { opacity: 0.8 } });
