let runtime: Promise<typeof import('maplibre-gl')> | undefined;
export function loadMapRuntime() { return runtime ??= import('maplibre-gl').catch(error => { runtime = undefined; throw error; }); }
export async function warmMapRuntime() {
  if (typeof window === 'undefined') return;
  try { const sdk = await loadMapRuntime(); sdk.prewarm(); } catch { /* Map keeps its normal retry/fallback. */ }
}
