import { withMapLocationPermission } from './mapPermission';
import { AppState } from 'react-native';
import { usableMapPosition, type MapPosition } from './mapLocation';
export async function currentMapLocation(ask: boolean, signal: AbortSignal): Promise<MapPosition | null> {
  try {
    const sdk = await import('expo-location');
    let permission = await sdk.getForegroundPermissionsAsync();
    if (!permission.granted && ask && permission.canAskAgain) permission = await withMapLocationPermission(() => sdk.requestForegroundPermissionsAsync());
    if (!permission.granted || signal.aborted || AppState.currentState !== 'active' || !await sdk.hasServicesEnabledAsync()) return null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const p = await Promise.race([sdk.getCurrentPositionAsync({ accuracy: sdk.Accuracy.Balanced, mayShowUserSettingsDialog: false }), new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), 9000); })]);
      if (!p || signal.aborted || AppState.currentState !== 'active') return null;
      const v = { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy ?? Infinity, sampledAt: p.timestamp };
      return usableMapPosition(v) ? v : null;
    } finally { clearTimeout(timer); }
  } catch { return null; }
}
