const MAX_BYTES = 500000;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const invalid = () => new TypeError('Use a clear JPEG or PNG photo, 200–2000 pixels per side, up to 2 megapixels and 500 KB.');
function dimensions(width, height) {
  if (width < 200 || height < 200 || width > 2000 || height > 2000 || width * height > 2000000) throw invalid();
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function concat(parts) {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}

// Strict non-interlaced, 8-bit grayscale/RGB/RGBA subset produced by the mobile
// compression pipeline. Stream inflation is bounded before any pixel allocation.
async function validatePng(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8, width, height, channels, ended = false, dataEnded = false;
  const imageData = [], retained = [bytes.slice(0, 8)];
  while (offset < bytes.length) {
    if (offset + 12 > bytes.length || ended) throw invalid();
    const length = view.getUint32(offset);
    if (length > MAX_BYTES || offset + length + 12 > bytes.length) throw invalid();
    const kind = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (!/^[A-Za-z]{4}$/.test(kind) || crc32(bytes.subarray(offset + 4, offset + 8 + length)) !== view.getUint32(offset + 8 + length)) throw invalid();
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (offset === 8 && kind !== 'IHDR') throw invalid();
    if (kind === 'IHDR') {
      if (offset !== 8 || length !== 13) throw invalid();
      width = view.getUint32(offset + 8); height = view.getUint32(offset + 12);
      dimensions(width, height);
      channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[data[9]];
      if (data[8] !== 8 || !channels || data[10] !== 0 || data[11] !== 0 || data[12] !== 0) throw invalid();
    } else if (kind === 'IDAT') {
      if (dataEnded) throw invalid();
      imageData.push(data);
    } else if (kind === 'IEND') {
      if (length !== 0 || imageData.length === 0) throw invalid();
      ended = true;
    } else {
      if (imageData.length) dataEnded = true;
      // Reject animation, palette/transparency variants and unknown critical chunks.
      if (kind[0] === kind[0].toUpperCase() || ['acTL', 'fcTL', 'fdAT', 'tRNS'].includes(kind)) throw invalid();
    }
    if (['IHDR', 'IDAT', 'IEND'].includes(kind)) retained.push(bytes.slice(offset, offset + length + 12));
    offset += length + 12;
  }
  if (!ended) throw invalid();
  const rowBytes = width * channels + 1;
  const expected = rowBytes * height;
  const stream = new Blob([concat(imageData)]).stream().pipeThrough(new DecompressionStream('deflate'));
  const reader = stream.getReader();
  let count = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (count + value.length > expected) throw invalid();
      for (let i = (rowBytes - count % rowBytes) % rowBytes; i < value.length; i += rowBytes) {
        if (value[i] > 4) throw invalid();
      }
      count += value.length;
    }
    if (count !== expected) throw invalid();
  } finally { await reader.cancel().catch(() => {}); }
  // Remove EXIF/text and other ancillary data from stored evidence.
  return concat(retained);
}

export async function validateEvidenceImage(bytes, mime, jpeg) {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > MAX_BYTES) throw invalid();
  try {
    if (mime === 'image/png' && PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)) {
      return { bytes: await validatePng(bytes), mime, extension: 'png' };
    }
    if (mime === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216 && bytes.at(-2) === 255 && bytes.at(-1) === 217) {
      const image = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true, tolerantDecoding: false, maxResolutionInMP: 2, maxMemoryUsageInMB: 48 });
      dimensions(image.width, image.height);
      const clean = jpeg.encode({ width: image.width, height: image.height, data: image.data }, 85).data;
      if (!clean.length || clean.length > MAX_BYTES) throw invalid();
      return { bytes: new Uint8Array(clean), mime, extension: 'jpg' };
    }
  } catch { throw invalid(); }
  throw invalid();
}
