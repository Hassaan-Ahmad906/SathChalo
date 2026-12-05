/** Bounded memory-only image encoding; also works without browser btoa in Hermes. */
export function privateImageDataUri(bytes: Uint8Array, mime: string): string {
  if (!['image/png', 'image/jpeg'].includes(mime) || bytes.length < 1 || bytes.length > 500000) throw new Error('Private image is unavailable.');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let encoded = '';
  for (let offset = 0; offset < bytes.length; offset += 3) {
    const first = bytes[offset]!, second = bytes[offset + 1] ?? 0, third = bytes[offset + 2] ?? 0;
    encoded += alphabet.charAt(first >> 2) + alphabet.charAt(((first & 3) << 4) | (second >> 4))
      + (offset + 1 < bytes.length ? alphabet.charAt(((second & 15) << 2) | (third >> 6)) : '=')
      + (offset + 2 < bytes.length ? alphabet.charAt(third & 63) : '=');
  }
  return `data:${mime};base64,${encoded}`;
}
