import type { SupabaseClient } from '@supabase/supabase-js';
import type { RoutePlan } from './roadRouting';
export type RideStatus = 'open' | 'in_progress' | 'completed' | 'cancelled' | 'expired';
export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'expired' | 'completed' | 'no_show';
export type Operation = { id: string; kind: 'publication' | 'booking' | 'trip' };
export type Pickup = { id: string; label: string; sequence: number };
export type Ride = { id: string; origin: string; destination: string; departureAt: string; seatsRemaining: number; contribution: number;
  driverName: string; vehicle: { type: 'car' | 'motorcycle'; model: string; color: string }; pickupPoints: Pickup[] };
export type Booking = { id: string; status: BookingStatus; pickupId: string; agreedContribution: number; displayName: string };
export type RideDetail = Ride & { role: 'driver' | 'passenger' | 'visitor'; status: RideStatus; seatsTotal: number;
  startedAt: string | null; completedAt: string | null; bookings: Booking[] };
export type Trip = { rideId: string; bookingId: string | null; role: 'driver' | 'passenger'; origin: string; destination: string;
  departureAt: string; rideStatus: RideStatus; bookingStatus: BookingStatus | null; seatsRemaining: number; contribution: number };
export type Vehicle = { id: string; type: 'car' | 'motorcycle'; model: string; color: string; capacity: number };
export type PublicPin = { latitude: number; longitude: number };
export type PublishDraft = { vehicleId: string; origin: string; destination: string; date: string; time: string; seats: string; contribution: string; pickups: string[]; pins?: (PublicPin | null)[]; routePlan?: RoutePlan | null };
export class RideError extends Error { constructor(message: string, public uncertain = false, public code?: string) { super(message); } }
const unavailable = () => new RideError('Your trip details could not be loaded. Refresh and try again.');
const rideStates: RideStatus[] = ['open', 'in_progress', 'completed', 'cancelled', 'expired'];
const bookingStates: BookingStatus[] = ['pending', 'confirmed', 'rejected', 'cancelled', 'expired', 'completed', 'no_show'];
export const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
function record(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) throw unavailable(); return v as Record<string, unknown>; }
function text(v: unknown, max = 120): string { if (typeof v !== 'string' || !v.trim() || v.length > max || /[\x00-\x1f]/.test(v)) throw unavailable(); return v; }
function identifier(v: unknown): string { if (!isUuid(v)) throw unavailable(); return v; }
function date(v: unknown): string { if (typeof v !== 'string' || !Number.isFinite(Date.parse(v))) throw unavailable(); return v; }
function integer(v: unknown, max = 8): number { if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > max) throw unavailable(); return v as number; }
function money(v: unknown): number { if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 99999999.99) throw unavailable(); return v; }
function state<T extends string>(v: unknown, choices: T[]): T { if (!choices.includes(v as T)) throw unavailable(); return v as T; }
function array<T>(v: unknown, max: number, parse: (item: unknown) => T): T[] { if (!Array.isArray(v) || v.length > max) throw unavailable(); return v.map(parse); }
function parseRide(v: unknown): Ride {
  const r = record(v), vehicle = record(r.vehicle);
  return { id: identifier(r.id), origin: text(r.origin), destination: text(r.destination), departureAt: date(r.departureAt),
    seatsRemaining: integer(r.seatsRemaining), contribution: money(r.contribution), driverName: text(r.driverName),
    vehicle: { type: state(vehicle.type, ['car', 'motorcycle']), model: text(vehicle.model, 100), color: text(vehicle.color, 40) },
    pickupPoints: array(r.pickupPoints, 8, (value) => { const p = record(value); return { id: identifier(p.id), label: text(p.label), sequence: integer(p.sequence) }; }) };
}
function parseDetail(v: unknown): RideDetail {
  const r = record(v), base = parseRide(v), total = integer(r.seatsTotal);
  if (total < 1 || base.seatsRemaining > total) throw unavailable();
  return { ...base, role: state(r.role, ['driver', 'passenger', 'visitor']), status: state(r.status, rideStates), seatsTotal: total,
    startedAt: r.startedAt === null ? null : date(r.startedAt), completedAt: r.completedAt === null ? null : date(r.completedAt),
    bookings: array(r.bookings, 100, (value) => { const b = record(value); return { id: identifier(b.id), status: state(b.status, bookingStates),
      pickupId: identifier(b.pickupId), agreedContribution: money(b.agreedContribution), displayName: text(b.displayName) }; }) };
}
async function account(client: SupabaseClient, accountId: string, signal: AbortSignal) {
  const session = await client.auth.getSession();
  if (signal.aborted || session.error || session.data.session?.user.id !== accountId) throw new RideError('Sign in again to continue.', false, 'AUTH');
}
async function rpc(client: SupabaseClient, accountId: string, name: string, args: Record<string, unknown>, signal: AbortSignal, mutation = false): Promise<unknown> {
  await account(client, accountId, signal);
  try {
    const result = await client.rpc(name, args).abortSignal(signal);
    if (result.error) {
      // PostgREST maps these explicit transaction failures to HTTP 500. Their
      // matching SQLSTATE means rollback, unlike a transport/gateway failure.
      const rolledBack = result.status === 500 && ['40001', '55000'].includes(result.error.code);
      if ((result.status >= 500 && !rolledBack) || result.status === 0) throw new RideError(mutation ? 'This action may have completed. Check the latest status before trying again.' : 'Trip details are temporarily unavailable. Check your connection and refresh.', mutation);
      const messages: Record<string, string> = { '42501': 'Current university or driver approval is needed for this action. Check Requests for your status.',
        '22023': 'Check the meeting point, departure and ride details.', '23505': 'This request already exists or changed. Refresh your trips.',
        '55000': 'This trip has changed. Refresh to see what is available.', P0001: 'This ride is full. Choose another ride or check again later.',
        '40001': 'Passenger requests changed. Refresh the trip before continuing.' };
      throw new RideError(messages[result.error.code] ?? 'Your request could not be confirmed. Check the latest status.', mutation && !messages[result.error.code], result.error.code);
    }
    return result.data;
  } catch (error) { if (error instanceof RideError) throw error; throw new RideError(mutation ? 'This action may have completed. Check the latest status before trying again.' : 'Check your connection and refresh your trips.', mutation); }
}
export function pakistanDate(now = Date.now()): string {
  const d = new Date(now + 5 * 3600000); return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
}
export function departureISO(day: string, time: string): string | null {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(day), clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (!parts || !clock) return null;
  const dd = Number(parts[1]), mm = Number(parts[2]), yyyy = Number(parts[3]), hh = Number(clock[1]), min = Number(clock[2]);
  if (yyyy < 2026 || yyyy > 2100 || hh > 23 || min > 59) return null;
  const check = new Date(Date.UTC(yyyy, mm - 1, dd));
  if (check.getUTCFullYear() !== yyyy || check.getUTCMonth() !== mm - 1 || check.getUTCDate() !== dd) return null;
  return new Date(Date.UTC(yyyy, mm - 1, dd, hh - 5, min)).toISOString();
}
export function publishErrors(draft: PublishDraft, capacity: number, now = Date.now()): string | null {
  if (!isUuid(draft.vehicleId) || [draft.origin, draft.destination].some(v => v.trim().length < 2 || v.trim().length > 120 || /[\x00-\x1f]/.test(v))
    || draft.origin.trim().toLowerCase() === draft.destination.trim().toLowerCase()) return 'Choose your approved vehicle and two different public areas.';
  const departure = departureISO(draft.date, draft.time);
  if (!departure || Date.parse(departure) <= now) return 'Choose a valid future departure in Pakistan time.';
  if (!/^[1-8]$/.test(draft.seats) || Number(draft.seats) > capacity) return 'Choose seats within the approved passenger capacity.';
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(draft.contribution) || Number(draft.contribution) > 99999999.99) return 'Enter a valid contribution in PKR, with up to two decimal places.';
  const points = draft.pickups.map(v => v.trim());
  if (draft.routePlan && !validPlan(draft.routePlan)) return 'Choose two different public route pins.';
  if (draft.pins && (draft.pins.length !== points.length || draft.pins.some(p => p !== null && (!Number.isFinite(p.latitude) || Math.abs(p.latitude) > 90 || !Number.isFinite(p.longitude) || Math.abs(p.longitude) > 180)))) return 'Check the public map pins or remove them to use landmark names.';
  if (points.length < 1 || points.length > 8 || points.some(v => v.length < 2 || v.length > 120 || /[\x00-\x1f]/.test(v)) || new Set(points.map(v => v.toLowerCase())).size !== points.length) return 'Choose distinct public meeting landmarks.';
  return null;
}
export const displayDeparture = (value: string) => new Date(value).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const displayPKR = (value: number) => `PKR ${value.toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
export async function searchRides(client: SupabaseClient, who: string, day: string, destination: string, signal: AbortSignal) {
  const start = departureISO(day, '00:00'); if (!start) throw new RideError('Choose a valid departure date.');
  return array(await rpc(client, who, 'search_rides', { p_from: start, p_until: new Date(Date.parse(start) + 86400000).toISOString(), p_destination: destination.trim(), p_limit: 50 }, signal), 50, parseRide);
}
export type MatchPreferences = { pickup: string; time: string; budget: string; pin?: PublicPin | null };
export type MatchReason = 'near_public_pickup' | 'public_waypoint_distance' | 'pickup_words_match' | 'pickup_words_overlap' | 'departure_fits' | 'within_budget' | 'neutral_rating' | 'trip_ratings';
export type RideMatch = { score: number; route: number; time: number; budget: number | null; rating: number;
  routeBasis: 'public_waypoint_distance' | 'waypoint_words' | 'coordinates_unavailable' | 'not_set'; waypointDistanceKm: number | null; reasons: MatchReason[] };
export type MatchedRide = Ride & { match?: RideMatch };
const matchReasons: MatchReason[] = ['near_public_pickup', 'public_waypoint_distance', 'pickup_words_match', 'pickup_words_overlap', 'departure_fits', 'within_budget', 'neutral_rating', 'trip_ratings'];
export const matchReasonText: Record<MatchReason, string> = { near_public_pickup: 'Near your chosen public pickup', public_waypoint_distance: 'Compared public pickup points',
  pickup_words_match: 'Public pickup matches your search', pickup_words_overlap: 'Similar public pickup name', departure_fits: 'Close to your preferred time', within_budget: 'Within your preferred budget', neutral_rating: 'Ratings not yet available', trip_ratings: 'Uses completed-trip ratings' };
export function weightedMatch(route: number, time: number, budget: number | null, rating: number): number {
  if ([route, time, rating, ...(budget === null ? [] : [budget])].some(v => !Number.isFinite(v) || v < 0 || v > 1)) throw unavailable();
  return 100 * (0.45 * route + 0.30 * time + 0.10 * rating + (budget === null ? 0 : 0.15 * budget)) / (budget === null ? 0.85 : 1);
}
function parseMatch(value: unknown): RideMatch {
  const r = record(value), factor = (v: unknown): number => { if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) throw unavailable(); return v; };
  if (!['waypoints-v1', 'waypoints-v2'].includes(r.version as string) || !['neutral_unavailable', 'completed_trips'].includes(r.ratingBasis as string)
    || (r.ratingBasis === 'neutral_unavailable' && r.rating !== 0.5) || (r.version === 'waypoints-v1' && r.ratingBasis !== 'neutral_unavailable')
    || typeof r.score !== 'number' || !Number.isFinite(r.score) || r.score < 0 || r.score > 100) throw unavailable();
  const route = factor(r.route), time = factor(r.time), budget = r.budget === null ? null : factor(r.budget), rating = factor(r.rating);
  if (Math.abs(weightedMatch(route, time, budget, rating) - r.score) > 0.06) throw unavailable();
  const distance = r.waypointDistanceKm;
  if (distance !== null && (typeof distance !== 'number' || !Number.isFinite(distance) || distance < 0 || distance > 20016)) throw unavailable();
  return { score: r.score, route, time, budget, rating,
    routeBasis: state(r.routeBasis, ['public_waypoint_distance', 'waypoint_words', 'coordinates_unavailable', 'not_set']), waypointDistanceKm: distance as number | null,
    reasons: array(r.reasons, 4, v => state(v, matchReasons)) };
}
function matchArguments(day: string, destination: string, preferences: MatchPreferences) {
  const start = departureISO(day, '00:00'), preferred = preferences.time ? departureISO(day, preferences.time) : null;
  if (!start || (preferences.time && !preferred) || preferences.pickup.length > 120 || /[\x00-\x1f]/.test(preferences.pickup)
    || (preferences.pin && (!Number.isFinite(preferences.pin.latitude) || Math.abs(preferences.pin.latitude) > 90 || !Number.isFinite(preferences.pin.longitude) || Math.abs(preferences.pin.longitude) > 180))
    || (preferences.budget !== '' && !/^\d{1,8}(\.\d{1,2})?$/.test(preferences.budget))) throw new RideError('Check your pickup, preferred time and budget.', false, '22023');
  return { p_from: start, p_until: new Date(Date.parse(start) + 86400000).toISOString(), p_destination: destination.trim(),
    p_pickup: preferences.pickup.trim(), p_preferred_at: preferred, p_budget: preferences.budget === '' ? null : Number(preferences.budget), p_latitude: preferences.pin?.latitude ?? null, p_longitude: preferences.pin?.longitude ?? null, p_limit: 50 };
}
export async function findRecommendedRides(client: SupabaseClient, who: string, day: string, destination: string, preferences: MatchPreferences, signal: AbortSignal): Promise<{ rides: MatchedRide[]; fallback: boolean }> {
  const args = matchArguments(day, destination, preferences);
  try {
    const data = await rpc(client, who, 'recommend_rides_with_feedback', args, signal);
    return { rides: array(data, 50, v => ({ ...parseRide(v), match: parseMatch(record(v).match) })), fallback: false };
  } catch (error) {
    if (signal.aborted || !(error instanceof RideError) || (error.code && !['PGRST202', 'PGRST204', '57014', 'XX000'].includes(error.code))) throw error;
    // Read-only availability fallback. Both RPCs independently recheck eligibility.
    return { rides: await searchRides(client, who, day, destination, signal), fallback: true };
  }
}
export type RideFilters = { origin: string; after: string; before: string; minSeats: string; maxPrice: string; minRating: string; maxDistance: string; pickup: string; pin: PublicPin | null };
export const emptyRideFilters: RideFilters = { origin: '', after: '', before: '', minSeats: '1', maxPrice: '', minRating: '', maxDistance: '', pickup: '', pin: null };
export function hasRideFilters(f: RideFilters) { return !!(f.origin.trim() || f.after || f.before || f.minSeats !== '1' || f.maxPrice || f.minRating || f.maxDistance); }
export async function findFilteredRides(client: SupabaseClient, who: string, day: string, destination: string, preferences: MatchPreferences | null, filters: RideFilters, signal: AbortSignal): Promise<{ rides: MatchedRide[]; fallback: boolean }> {
  const f = filters, args = matchArguments(day, destination, preferences ?? { pickup: '', time: '', budget: '' });
  const lower = f.after ? departureISO(day, f.after) : args.p_from, upper = f.before ? departureISO(day, f.before) : args.p_until;
  if (f.origin.length > 120 || /[\x00-\x1f]/.test(f.origin) || !/^[1-8]$/.test(f.minSeats)
    || (f.maxPrice !== '' && !/^\d{1,8}(\.\d{1,2})?$/.test(f.maxPrice))
    || (f.minRating !== '' && (!/^[1-5](\.\d)?$/.test(f.minRating) || Number(f.minRating) > 5))
    || (f.maxDistance !== '' && (!/^\d{1,3}(\.\d{1,2})?$/.test(f.maxDistance) || Number(f.maxDistance) < 0.1 || Number(f.maxDistance) > 100 || !f.pin))
    || !lower || !upper || Date.parse(upper) <= Date.parse(lower)) throw new RideError('Check the filters and departure window. Distance needs a public pickup pin.', false, '22023');
  if (f.maxDistance && f.pin) {
    if (!Number.isFinite(f.pin.latitude) || Math.abs(f.pin.latitude) > 90 || !Number.isFinite(f.pin.longitude) || Math.abs(f.pin.longitude) > 180) throw new RideError('Choose a valid public pickup pin.', false, '22023');
    args.p_latitude = f.pin.latitude; args.p_longitude = f.pin.longitude;
  }
  // A soft time preference outside the hard window cannot affect its eligibility.
  if (args.p_preferred_at && (Date.parse(args.p_preferred_at) < Date.parse(lower) || Date.parse(args.p_preferred_at) >= Date.parse(upper))) args.p_preferred_at = null;
  const data = await rpc(client, who, 'search_filtered_rides', { ...args, p_from: lower, p_until: upper, p_origin: f.origin.trim(), p_min_seats: Number(f.minSeats),
    p_max_price: f.maxPrice === '' ? null : Number(f.maxPrice), p_min_rating: f.minRating === '' ? null : Number(f.minRating), p_max_distance: f.maxDistance === '' ? null : Number(f.maxDistance) }, signal);
  // Never fall back to unfiltered results when hard filters cannot be applied.
  return { rides: array(data, 50, v => ({ ...parseRide(v), match: parseMatch(record(v).match) })), fallback: false };
}
export async function getRide(client: SupabaseClient, who: string, id: string, signal: AbortSignal) {
  if (!isUuid(id)) throw unavailable(); const result = parseDetail(await rpc(client, who, 'get_ride', { p_ride_id: id }, signal)); if (result.id !== id) throw unavailable(); return result;
}
export type MapPickup = Pickup & { latitude: number | null; longitude: number | null };
export type RideMap = { rideId: string; points: MapPickup[]; routePlan: RoutePlan | null };
function validPlan(value: unknown): value is RoutePlan {
  if (!value || typeof value !== 'object') return false;
  const p = value as RoutePlan;
  return ['fastest', 'shortest'].includes(p.mode) && [p.origin, p.destination].every(pt => pt && typeof pt.latitude === 'number' && Number.isFinite(pt.latitude) && Math.abs(pt.latitude) <= 90 && typeof pt.longitude === 'number' && Number.isFinite(pt.longitude) && Math.abs(pt.longitude) <= 180)
    && (p.origin.latitude !== p.destination.latitude || p.origin.longitude !== p.destination.longitude);
}
function parseRideMap(value: unknown): RideMap {
  const r = record(value), points = array(r.points, 8, value => {
    const p = record(value), latitude = p.latitude, longitude = p.longitude;
    if ((latitude === null) !== (longitude === null) || (latitude !== null && (typeof latitude !== 'number' || !Number.isFinite(latitude) || Math.abs(latitude) > 90
      || typeof longitude !== 'number' || !Number.isFinite(longitude) || Math.abs(longitude) > 180))) throw unavailable();
    return { id: identifier(p.id), label: text(p.label), sequence: integer(p.sequence), latitude: latitude as number | null, longitude: longitude as number | null };
  });
  if (new Set(points.map(p => p.id)).size !== points.length || points.some((p, i) => p.sequence < 1 || (i > 0 && p.sequence <= points[i - 1]!.sequence))) throw unavailable();
  if (r.routePlan != null && !validPlan(r.routePlan)) throw unavailable();
  return { rideId: identifier(r.rideId), points, routePlan: r.routePlan == null ? null : { origin: { latitude: r.routePlan.origin.latitude, longitude: r.routePlan.origin.longitude }, destination: { latitude: r.routePlan.destination.latitude, longitude: r.routePlan.destination.longitude }, mode: r.routePlan.mode } };
}
export async function getRideMap(client: SupabaseClient, who: string, id: string, signal: AbortSignal): Promise<RideMap[]> {
  if (!isUuid(id)) throw unavailable(); const result = parseRideMap(await rpc(client, who, 'get_ride_map', { p_ride_id: id }, signal));
  if (result.rideId !== id) throw unavailable(); return [result];
}
export async function getDiscoveryMaps(client: SupabaseClient, who: string, day: string, destination: string, ids: string[], signal: AbortSignal): Promise<RideMap[]> {
  const start = departureISO(day, '00:00'); if (!start || ids.length < 1 || ids.length > 50 || ids.some(id => !isUuid(id)) || new Set(ids).size !== ids.length) throw unavailable();
  const result = array(await rpc(client, who, 'get_discovery_map', { p_from: start, p_until: new Date(Date.parse(start) + 86400000).toISOString(), p_destination: destination.trim(), p_ride_ids: ids }, signal), 50, parseRideMap);
  if (result.some(r => !ids.includes(r.rideId)) || new Set(result.map(r => r.rideId)).size !== result.length) throw unavailable(); return result;
}
export async function listTrips(client: SupabaseClient, who: string, history: boolean, signal: AbortSignal) {
  return array(await rpc(client, who, 'list_my_trips', { p_history: history, p_limit: 50 }, signal), 50, (value): Trip => {
    const r = record(value); return { rideId: identifier(r.rideId), bookingId: r.bookingId === null ? null : identifier(r.bookingId), role: state(r.role, ['driver', 'passenger']),
      origin: text(r.origin), destination: text(r.destination), departureAt: date(r.departureAt), rideStatus: state(r.rideStatus, rideStates),
      bookingStatus: r.bookingStatus === null ? null : state(r.bookingStatus, bookingStates), seatsRemaining: integer(r.seatsRemaining), contribution: money(r.contribution) };
  });
}
export async function eligibleVehicles(client: SupabaseClient, who: string, signal: AbortSignal): Promise<Vehicle[]> {
  await account(client, who, signal);
  const result = await client.from('vehicles').select('id,vehicle_type,model,color,passenger_capacity').eq('driver_id', who).eq('status', 'verified').limit(3).abortSignal(signal);
  if (result.error) throw unavailable();
  const vehicles = array(result.data, 3, value => { const v = record(value); return { id: identifier(v.id), type: state(v.vehicle_type, ['car', 'motorcycle']),
    model: text(v.model, 100), color: text(v.color, 40), capacity: integer(v.passenger_capacity) }; });
  const eligible: Vehicle[] = [];
  for (const vehicle of vehicles) if (await rpc(client, who, 'get_my_driver_eligibility', { p_vehicle_id: vehicle.id }, signal) === true) eligible.push(vehicle);
  return eligible;
}
export async function publishRide(client: SupabaseClient, who: string, operationId: string, draft: PublishDraft, capacity: number, signal: AbortSignal) {
  const error = publishErrors(draft, capacity); if (error || !isUuid(operationId)) throw new RideError(error ?? 'Refresh the ride before submitting.');
  const value = await rpc(client, who, draft.routePlan ? 'publish_mapped_ride' : 'publish_ride', { p_operation_id: operationId, p_vehicle_id: draft.vehicleId, p_origin: draft.origin.trim(), p_destination: draft.destination.trim(),
    p_departure_at: departureISO(draft.date, draft.time), p_seats: Number(draft.seats), p_contribution: Number(draft.contribution), p_pickups: draft.pickups.map((label, i) => ({ label: label.trim(), ...(draft.pins?.[i] ? { latitude: draft.pins[i].latitude, longitude: draft.pins[i].longitude } : {}) })), ...(draft.routePlan ? { p_route_plan: draft.routePlan } : {}) }, signal, true);
  if (!isUuid(value)) throw new RideError('Publication was not confirmed. Check your trips before trying again.', true); return value;
}
export type Action = 'request' | 'accept' | 'reject' | 'cancel_booking' | 'start' | 'complete' | 'cancel_ride';
export async function actOnRide(client: SupabaseClient, who: string, operationId: string, action: Action, rideId: string, bookingId: string | null, pickupId: string, signal: AbortSignal) {
  if (!isUuid(operationId) || !isUuid(rideId)) throw unavailable();
  let name: string, args: Record<string, unknown>;
  if (action === 'request') { if (!isUuid(pickupId)) throw new RideError('Choose your public pickup point.'); name = 'request_booking'; args = { p_operation_id: operationId, p_ride_id: rideId, p_pickup_id: pickupId }; }
  else if (['accept', 'reject', 'cancel_booking'].includes(action)) { if (!isUuid(bookingId)) throw unavailable(); name = action === 'cancel_booking' ? action : `${action}_booking`; args = { p_operation_id: operationId, p_booking_id: bookingId }; }
  else { name = action === 'cancel_ride' ? action : `${action}_ride`; args = { p_operation_id: operationId, p_ride_id: rideId }; }
  const value = await rpc(client, who, name, args, signal, true);
  let result: Record<string, unknown>;
  try { result = record(value); } catch { throw new RideError('The action was not confirmed. Check the latest status.', true); }
  if (result.operationId !== operationId || result.rideId !== rideId || (['request', 'accept', 'reject', 'cancel_booking'].includes(action)
    ? !isUuid(result.bookingId) || (bookingId !== null && result.bookingId !== bookingId) || !bookingStates.includes(result.status as BookingStatus)
    : !rideStates.includes(result.status as RideStatus))) throw new RideError('The action was not confirmed. Check the latest status.', true);
}
export async function resolveOperation(client: SupabaseClient, who: string, operation: Operation, signal: AbortSignal): Promise<string | null> {
  const value = await rpc(client, who, 'resolve_ride_operation', { p_operation_id: operation.id, p_kind: operation.kind }, signal);
  if (value === null) return null; const r = record(value);
  if (r.operationId !== operation.id || r.kind !== operation.kind) throw unavailable(); return identifier(r.rideId);
}
