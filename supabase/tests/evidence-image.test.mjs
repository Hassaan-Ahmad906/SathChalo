import assert from 'node:assert/strict';
import { test } from 'node:test';
import jpeg from 'jpeg-js';
import { validateEvidenceImage } from '../functions/_shared/evidence-image.mjs';
import { chunk, png } from './evidence-fixture.mjs';

test('valid PNG scanlines are decoded with bounded inflation; metadata is removed', async () => {
  const clean = png();
  const source = png({ extra: [chunk('tEXt', new TextEncoder().encode('Location\0Synthetic location'))] });
  const result = await validateEvidenceImage(source, 'image/png', jpeg);
  assert.deepEqual(result.bytes, clean);
  assert.equal(result.extension, 'png');
});
test('PNG CRC corruption, truncated pixels, trailing bytes, animation and invalid filters are rejected', async () => {
  const corrupt = png(); corrupt[corrupt.length - 1] ^= 1;
  const raw = new Uint8Array((300 * 3 + 1) * 220); raw[0] = 5;
  for (const bytes of [corrupt, png({ raw: raw.slice(1) }), png({ raw }),
    new Uint8Array([...png(), 1]), png({ extra: [chunk('acTL', new Uint8Array(8))] }),
    png({ width: 50000, height: 50000, dimensionsOnly: true }),
    png({ raw: new Uint8Array(raw.length * 4) })]) {
    await assert.rejects(validateEvidenceImage(bytes, 'image/png', jpeg), TypeError);
  }
});
test('JPEG pixels are decoded and re-encoded without supplied metadata', async () => {
  const source = jpeg.encode({ width: 320, height: 240, data: new Uint8Array(320 * 240 * 4) }, 75).data;
  const result = await validateEvidenceImage(source, 'image/jpeg', jpeg);
  assert.equal(result.extension, 'jpg');
  const decoded = jpeg.decode(result.bytes, { useTArray: true });
  assert.equal(decoded.width, 320); assert.equal(decoded.height, 240);
  await assert.rejects(validateEvidenceImage(source.slice(0, 40), 'image/jpeg', jpeg), TypeError);
});
test('MIME spoofing, magic-only files, tiny images and over-limit files are rejected', async () => {
  for (const [bytes, mime] of [[png(), 'image/jpeg'], [new Uint8Array([255,216,255,217]), 'image/jpeg'],
    [png({ width: 32, height: 32 }), 'image/png'], [new Uint8Array(500001), 'image/png'], [png(), 'application/pdf']]) {
    await assert.rejects(validateEvidenceImage(bytes, mime, jpeg), TypeError);
  }
});
