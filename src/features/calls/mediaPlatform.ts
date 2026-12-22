// Browser permission prompts are requested by the SDK only after admission.
export const isMediaPermissionPending = () => false;
export async function prepareMedia(_video: boolean, signal?: AbortSignal) { if (signal?.aborted) throw new Error('aborted'); }
export async function startAudio(_speaker: boolean, signal?: AbortSignal) { if (signal?.aborted) throw new Error('aborted'); }
export async function stopAudio() {}
export async function selectSpeaker(_speaker: boolean): Promise<boolean> { return false; }
