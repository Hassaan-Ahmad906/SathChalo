# Map-focused beta

Current academic build and publication state: [beta.14 handoff](APK_BETA14_HANDOFF.md). Dated release references below remain historical.

## 28 December device-local map orientation

Home warms SDK code/workers without a hidden map, tile prefetch or location
request. Visible maps can reuse already-granted foreground permission; My location
explicitly asks when needed. Native previews request one High-accuracy foreground fix, suppress extra accuracy-settings prompts and wait for map readiness before centering. A fresh fix centers an empty map and adds a
blue local marker. Approximate fixes up to10km are labelled Approximate location
and use a wider city zoom; precise fixes use street zoom. Older than2minutes or
unmeasured/unbounded fixes are rejected. Leaving/backgrounding/expiry clears the
preview; location centering does not publish a pickup or start sharing.

Map tiles for the visible viewport still go to the existing map provider, which
can observe requested areas/IP. The fix is not automatically sent to geocoding,
directions, another rider, storage or the backend. Search/pin confirmation remains
explicit and separate from trip GPS sharing. SDK warming is not offline map
download or a promise of zero network load.


Approved 25 December 2026. Implementation is incremental on develop; beta.6
remains the released APK until the new native binary passes its checks.

## Integrated place selection (25 December update)

26 December shared-trip update: fastest is the default recommendation, alternatives
are muted lines, and passenger search/previews have no route-selection controls.
Driver planning uses a compact Route options sheet. Once started, a canonical
server-generated ORS road pair is shared across Android/web; driver preference
and revision determine the selected geometry for both roles. Passenger cannot
change it. One initializer lease prevents duplicate provider work. Selection
requires current driver/campus/booking/vehicle/student eligibility and a current
revision; changes are rate-bounded. Route/jobs purge on completion/revocation/
expiry. Existing server quotas and free keys are reused.

Shared geometry uses published public start/end/meeting pins only. No GPS is
sent to the directions provider by this workflow, and no movement trail is stored.
Private GPS retains opt-in foreground60s leases. Fresh driver samples derive
approximate remaining distance/time and completed/remaining map lines locally;
both clients use the same canonical route. Follow driver/self, A/B/stops and
labelled participant markers improve orientation. No traffic-aware ETA, automatic
off-route recalculation or background navigation claim. Driver may choose the
stored alternative; agreed public meeting points and contribution stay unchanged.
Legacy landmark-only rides retain location/map fallback instead of fabricated
road geometry. Shared route data carries HeiGIT/openrouteservice, OpenStreetMap
and CC BY-SA4.0 attribution; MapTiler responses are never server-shared.

Search suggestions and the map now share one selection: choosing a suggestion
centres its pin; tapping the map reverse-names that exact coordinate. Editing
the text clears the old pin. Failed naming keeps manual public-name entry.
Requests debounce650ms, cancel superseded work and use bounded personal caches.
Offering and finding rides automatically compare true fastest/shortest driving
routes, with distance/time, an alternative line and bounds covering road geometry.
Changing the selected option reuses the comparison; posting wizard steps share
a15-minute cache. No traffic-aware or guaranteed globally optimal route claim.

Mapped discovery intersects the existing maximum50 eligible server results with
their authorized public endpoint/pickup pins, within5km by default (straight-line,
explicitly labelled). It does not use provider-formatted names as a substring
filter. Server campus/approval/hard filters remain mandatory. Landmark-only rides
remain discoverable through the existing text/list flow; no pins are invented.

PC lookup/routing uses a separate server-only openrouteservice adapter. Android
retains direct restricted MapTiler; its key restriction is never weakened/proxied.
The new gateway authenticates online, checks current student approval and reserves
serialized database budgets before fixed-host provider requests. It returns only
bounded place/route DTOs; counters store no query, coordinates or movement trail.
Native routing allowance is40/day/student, still5000 aggregate requests/month.
ORS ceilings:900 lookups/day,1800 routes/day;120 of each/student/day;
20 lookup or30 route/minute aggregate,4 total/second. No automatic retries.
Live-GPS route-to-meeting remains an explicit action and discloses the provider.

Configuration: create an openrouteservice Standard FREE account at
https://account.heigit.org/ (no card/billing). Save its key only in ignored
`.cache/supabase/maps-secrets.env` as `ORS_API_KEY=...`, then confirm the free
plan before enabling live usage. Never put this key in`.env` or Expo variables.
`MAP_ALLOWED_ORIGINS` is an exact web allowlist; the gateway otherwise inherits
the existing `VERIFICATION_ALLOWED_ORIGINS`. No wildcard. Native without Origin
still requires a current Supabase session. Planning endpoint: `map-services`.
Started-trip endpoint: `shared-trip-route`, with authenticated body `{rideId}`.
Apply `20261226000100_shared_trip_routes.sql` once, then deploy the new function
using `node scripts/deploy-map-services.mjs shared-trip-route`. It reuses the
existing server-only `ORS_API_KEY` and exact origin allowlist; no extra app key.
Never replay an applied migration or expose the service-role key to a client.
Owner confirmed Standard free with no billing/payment method. The saved key
is configured only in Supabase secrets. Live service-key checks and approved-session PC acceptance pass for
forward/reverse, automatic road comparison, preference reuse and recalculation.
Native integration does not require that additional provider.

Use the current fixed hosts/paths: `api.heigit.org/pelias/v1/` for geocoding and
`api.heigit.org/openrouteservice/v2/directions/` for driving routes. The earlier
ORS host returned410 in live acceptance. See the provider's
[migration notice](https://ask.openrouteservice.org/t/deprecating-api-openrouteservice-org-in-favour-of-api-heigit-org/7912).
Four bounded public-landmark checks pass on the new host: two suggestions,
exact-pin reverse naming, fastest61 road points/4.2265km/359.8s and shortest60
points/3.8787km/579.3s. These are one public Lahore example, not traffic or
performance guarantees; no user GPS/session/booking data was sent by that check.

## Providers and zero-cost boundary

- MapLibre Native 11.5.2 and MapLibre GL JS 5.24.2 render Android/web maps.
  The maintained 5.x web bundle includes its worker; no CDN script is injected.
- OpenFreeMap Liberty/Dark styles require no account/key or billing. Preserve
  OpenFreeMap, OpenMapTiles and OpenStreetMap attribution. Public service is
  best effort; retain accessible landmark/list alternatives during failure.
- MapTiler remains the direct geocoding/directions provider. Existing public
  Android key restrictions remain unchanged. No server proxy, shared provider
  cache, automatic requests on every GPS movement or community OSM tile fallback.
  Free account limits still apply: 100,000 request units/month, eight/route.
- Browser road requests now use the server-only ORS adapter above, or an
  optional separately authorized browser key. Never remove the existing native
  User-Agent restriction just to make web work.
- Expo Location 58.0.23 is pinned to the installed SDK's compatibility manifest.
  Adding native location functionality requires rebuilding/installing the APK.

## Delivery and acceptance

1. Free Android/web basemap with theme, pins and road/live-marker layers.
2. Embedded discovery/detail maps, public start/end selection and direct road
   routing with shortest/fastest options and distance/estimated-time summaries.
3. Database-authorized, opt-in foreground positions for confirmed trips only,
   with revocation, expiry, caps and no public positions or stored movement trail.
4. Native APK build and simulator checks; actual GPS/permission/two-device
   movement and background behavior need physical-phone acceptance.

Initial basemap slice changes no hosted schema/settings, grants or live data.
No route/GPS acceptance is implied by a successful basemap render.

## Implemented workflow and privacy

Find a ride has an inline overview of currently authorized public result pins,
Map and rides/List only, selected-ride road preview and an expanded map. Offer
a ride accepts optional PUBLIC start/destination pins, ordered meeting points
and a fastest/shortest preference. Mapped publication wraps the existing RPC;
exact operation retries, approval and seat invariants remain enforced. Old rides
work without endpoint pins. No live GPS enters discovery or public map DTOs.

Show road route makes a DIRECT request only on explicit action, with a15-minute,
12-entry personal memory cache. Geometry is never cached/shared by our server.
Reserve at most10 calls/account/day and5,000 calls/pilot/month (40,000 routing
units); failures consume a reservation. An extracted PUBLIC key can bypass app
reservations, so the provider Free limit remains authoritative. No paid fallback.
Car-profile routes give estimates, not live traffic or vehicle-specific driving
instructions; observe road restrictions. Live route-to-person captures an
explicit snapshot for a manual estimate, never a new route on each GPS update.

Live trip map requires a confirmed booking, current approvals and explicit
checkbox/button consent. Available from one hour before departure (15-minute
late-start allowance) and during trips started within six hours. Driver sees
eligible accepted passengers; passengers see driver/self, never one another.
Each account has one ride/session-bound latest-point lease. No movement-history
table. Freshness<=30s, future tolerance5s, accuracy<=200m, server10s/client15s
minimum updates. Lease expires60s after an accepted update; consent lasts2h max.
Client stops after50s without an acknowledged update. Forty thousand accepted
updates/month cap pilot transport; stopping remains available after quota or
approval expiry. Expired samples are unreadable; the free minute cron physically
purges them normally within the following minute, without an availability SLA.
Provider logs/database backups require institutional retention review as well.

Reads/writes reauthorize current student/campus/university, driver licence and
vehicle, confirmed booking, ride time/state and blocks. Revocation triggers
erase invalid samples; reads never rely on triggers alone. Private tables/helpers
deny all app roles. Realtime owner channels send EMPTY `location` hints only;
existing chat/call listeners ignore them. Poll/rejoin fetches reauthorize.
Session-bound Stop cannot delete another device's newer lease. Leaving the map,
backgrounding, unmount/logout or authorization failure stops capture immediately;
server cleanup is best effort and expiry bounds offline/unknown outcomes.

The live modal survives parent detail loading/OS permission UI while its own
data clears/revalidates. Existing detail privacy guards are unchanged. Camera
centering resolves current eligible shared points. Precise GPS is used only
after consent; no IP fallback. Android background permission/service are disabled.
Map tiles come from OpenFreeMap (viewport visible to that provider); optional
road directions disclose the selected positions to MapTiler before calculation.
This is TLS/private authorization, not end-to-end encrypted GPS. Do not interact
with the app while driving.

PC maps/browser GPS work without a MapTiler key. Native restricted keys are never
sent from browsers. MapTiler Free currently permits one key: leave browser road
routing unconfigured unless a separately authorized key already exists without
cost. Do not weaken native restrictions or enable billing for the optional
EXPO_PUBLIC_MAPTILER_WEB_API_KEY. Android uses the existing Free public key.

## Deployment and evidence

Both25 December migrations and the existing-free minute expiry job are applied
in development. Auth/SMTP/Google, billing, real approvals and the released APK
were unchanged. Metadata12 flags/six anonymous denials pass; schema1,093/1,093
and history33/33 match. Recheck with `node --env-file-if-exists=.env
scripts/check-live-maps.mjs`; it reads metadata, not application locations.

Full backend336/336 passes, followed by an extra public-map/GPS separation case.
Four independent PostgreSQL races pass and dispose isolated containers. Initial
ride browser20 cases:17 passed/3 failed (cold route wait and two modal failures).
After fixes, focused8/8 passes covering all failures plus map/list and GPS consent,
publication/close/background/revocation. Passing union24 scenarios, not one clean
24-case run. Native permission/watch adapter4/4 and client/location-hint8/8 pass.
Mapped pin publication and chat/call smoke checks follow; report their actual
outcome in PROJECT_STATUS.md. Actual moving-phone GPS accuracy, permission UX,
two-device sharing and Android road coverage remain manual acceptance on the new
APK. Synthetic browser/native-adapter checks do not prove physical behavior.

Final checks: mapped canvas pin publication and chat/call smoke pass3/3;
full unit143/143 and final location12/12 pass. Passing browser evidence now
covers25 ride scenarios plus two communication cases across runs. A synthetic
planner screenshot was inspected; its mocked green map is not coverage evidence.
The public provider probe establishes routing entitlement separately.

## Checked Android artifact

Local beta.7/code8 is built fromcdc49fe and inspected; checksum/install details
are in APK_BETA7_HANDOFF.md. It uses the preceding certificate, passes binary/
permission/known-server-key checks and restores Home after an AVD update. Actual
native dark basemap roads and readable labels render with Hardware graphics.
The same APK showed blue label blocks under SwiftShader; explicit `-gpu host`
resolves this on the tested Intel Iris Xe AVD. No application renderer workaround
or AVD wipe was needed. Actual moving/two-phone GPS/native route/permission tests
remain manual. Public release is still beta.6; no merge/release is implied.

Final metadata check now has13 passing flags, adding a recent ACTUAL successful
expiry-job run. Final localhost8083 responds200 from the current committed source.

Official references checked 25 December:
- https://openfreemap.org/quick_start/
- https://maplibre.org/maplibre-gl-js/docs/
- https://docs.maptiler.com/cloud/api/routing/
- https://www.maptiler.com/terms/cloud/
- https://docs.maptiler.com/guides/account/sessions-vs-requests/
- https://docs.expo.dev/versions/v58.0.0/sdk/location/
