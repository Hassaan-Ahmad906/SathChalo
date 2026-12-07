// Browser calling uses livekit-client directly; never load React Native WebRTC
// into a web bundle. A native-only implementation is selected by Metro.
export async function initializeNativeMedia(): Promise<boolean> { return false; }
