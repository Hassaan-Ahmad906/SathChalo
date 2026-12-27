const assert = require('node:assert/strict'), { test } = require('node:test');
const ts = require('typescript'), fs = require('node:fs'), api = {};
new Function('exports', ts.transpileModule(fs.readFileSync('src/features/calls/videoLayout.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api);
test('video frame preserves portrait, landscape and rotation proportions within available space', () => {
  for (const bounds of [{ width: 345, height: 440 }, { width: 720, height: 130 }, { width: 280, height: 250 }]) {
    for (const aspect of [9 / 16, 16 / 9, 1, .25, 4]) {
      const fit = api.fitVideo(bounds, aspect);
      assert.ok(fit.width <= bounds.width && fit.height <= bounds.height + 1e-9);
      assert.ok(Math.abs(fit.width / fit.height - aspect) < 1e-9);
      assert.ok(Math.abs(fit.width - bounds.width) < 1e-9 || Math.abs(fit.height - bounds.height) < 1e-9);
      const preview = api.previewVideo(fit, 9 / 16);
      if (preview) { assert.ok(preview.width + 20 < fit.width); assert.ok(preview.height + 20 < fit.height); assert.equal(preview.width / preview.height, 9 / 16); }
    }
  }
});
test('invalid dimensions are bounded; small frames omit the overlay instead of hiding the caller', () => {
  for (const size of [undefined, {}, { width: 0, height: 720 }, { width: Infinity, height: 720 }, { width: 9000, height: 720 }]) assert.equal(api.videoAspect(size), 9 / 16);
  assert.deepEqual(api.fitVideo({ width: 100, height: 0 }, 1), { width: 0, height: 0 });
  assert.equal(api.previewVideo({ width: 150, height: 100 }, 1), null);
  assert.equal(api.cameraAspect({ track: { mediaStreamTrack: { getSettings() { throw Error('ended'); } } }, dimensions: { width: 1280, height: 720 } }), 16 / 9);
  assert.equal(api.cameraAspect({ track: { mediaStreamTrack: { getSettings: () => ({ width: 720, height: 1280 }) } }, dimensions: { width: 1280, height: 720 } }), 9 / 16);
});
