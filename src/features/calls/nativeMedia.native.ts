let initialization: Promise<boolean> | undefined;

// Registration does not capture media, request permissions, sign a token or
// connect to a room. Calls must separately pass the protected admission flow.
export function initializeNativeMedia(): Promise<boolean> {
  initialization ??= import('@livekit/react-native').then(sdk => {
    sdk.registerGlobals();
    return true;
  }).catch(() => false);
  return initialization;
}
