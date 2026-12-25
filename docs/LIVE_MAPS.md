# Map-focused beta

Approved 25 December 2026. Implementation is incremental on develop; beta.6
remains the released APK until the new native binary passes its checks.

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
- Browser road requests require a separately authorized browser key; never
  remove the existing native User-Agent restriction just to make web work.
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

Official references checked 25 December:
- https://openfreemap.org/quick_start/
- https://maplibre.org/maplibre-gl-js/docs/
- https://docs.maptiler.com/cloud/api/routing/
- https://www.maptiler.com/terms/cloud/
- https://docs.maptiler.com/guides/account/sessions-vs-requests/
- https://docs.expo.dev/versions/v58.0.0/sdk/location/
