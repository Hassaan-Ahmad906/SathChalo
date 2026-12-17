import { deflateSync } from 'node:zlib';
import { Buffer } from 'node:buffer';

// Generated pixels only; no photos or document likenesses.
export function chunk(kind, bytes) {
  const type = new TextEncoder().encode(kind);
  const result = new Uint8Array(bytes.length + 12);
  const view = new DataView(result.buffer);
  view.setUint32(0, bytes.length); result.set(type, 4); result.set(bytes, 8);
  let crc = 0xffffffff;
  for (const byte of result.subarray(4, bytes.length + 8)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  view.setUint32(bytes.length + 8, (crc ^ 0xffffffff) >>> 0);
  return result;
}
export function png({ width = 300, height = 220, raw, extra = [], dimensionsOnly = false } = {}) {
  const header = new Uint8Array(13), view = new DataView(header.buffer);
  view.setUint32(0, width); view.setUint32(4, height); header[8] = 8; header[9] = 2;
  const pixels = raw ?? new Uint8Array(dimensionsOnly ? 0 : (width * 3 + 1) * height);
  return new Uint8Array(Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header), ...extra,
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', new Uint8Array()),
  ]));
}
