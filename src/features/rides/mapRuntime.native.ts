let runtime: Promise<typeof import('@maplibre/maplibre-react-native')> | undefined;
export function loadMapRuntime() {
  return runtime ??= import('@maplibre/maplibre-react-native').then(sdk => {
    sdk.LogManager.setLogLevel('error'); sdk.LogManager.onLog(() => true); return sdk;
  }).catch(error => { runtime = undefined; throw error; });
}
// Warm code only: no hidden map, tile downloads, geocoder call or location permission.
export async function warmMapRuntime() { try { await loadMapRuntime(); } catch {} }
