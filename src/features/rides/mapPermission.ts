// An OS permission prompt is a temporary interruption, not navigation away.
// This exception belongs only to the public picker; location preview cleanup
// and every private-data/verification handler keep their normal background rules.
let pending = 0;
export async function withMapLocationPermission<T>(request: () => Promise<T>): Promise<T> {
  pending++;
  try { return await request(); } finally { pending--; }
}
export function dismissMapPickerOnState(state: string) { return state !== 'active' && pending === 0; }
export function mapLocationPermissionPending() { return pending > 0; }
