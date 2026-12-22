// Supabase's PKCE helper expects WebCrypto, which Hermes does not provide.
// Install only missing operations; browsers retain their complete implementation.
type IntegerArray = Uint8Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;
export type PkceCrypto = {
  getRandomValues?: <T extends IntegerArray>(value: T) => T;
  subtle?: { digest?: (algorithm: string, data: Uint8Array<ArrayBuffer>) => Promise<ArrayBuffer> };
};
export function installPkceCrypto(target: { crypto?: PkceCrypto }, native: {
  random: <T extends IntegerArray>(value: T) => T;
  sha256: (value: Uint8Array<ArrayBuffer>) => Promise<ArrayBuffer>;
}) {
  const crypto = target.crypto ?? (target.crypto = {});
  crypto.getRandomValues ??= native.random;
  const subtle = crypto.subtle ?? (crypto.subtle = {});
  subtle.digest ??= async (algorithm, data) => {
    if (algorithm !== 'SHA-256') throw new Error('Unsupported digest algorithm.');
    return native.sha256(data);
  };
}
