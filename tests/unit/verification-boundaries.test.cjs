const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const filename = resolve(__dirname, '../../src/features/verification/cacheOwnership.ts');
const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const exportsForTest = {};
new Function('exports', 'URL', compiled)(exportsForTest, URL);
const { isOwnedCacheFile } = exportsForTest;
const cache = 'file:///data/user/0/pk.edu.sathchalo.app/cache/';
test('verification cleanup recognizes nested app cache files without treating the cache root as a file', () => {
  assert.equal(isOwnedCacheFile(`${cache}ImagePicker/qa.jpg`, cache), true);
  assert.equal(isOwnedCacheFile(`${cache}ImageManipulator/qa%20photo.jpg`, cache), true);
  assert.equal(isOwnedCacheFile(cache, cache), false);
});
test('verification cleanup rejects gallery originals, external paths, siblings, traversal and other URI schemes', () => {
  for (const uri of ['file:///sdcard/Pictures/original.jpg', 'file:///data/user/0/pk.edu.sathchalo.app/files/photo.jpg',
    `${cache.slice(0, -1)}-other/photo.jpg`, `${cache}../files/photo.jpg`, `${cache}%2e%2e/files/photo.jpg`,
    `${cache}%2e%2e%2ffiles/photo.jpg`, `file://other-host/data/user/0/pk.edu.sathchalo.app/cache/qa.jpg`,
    `${cache}ImagePicker/`, `${cache}qa.jpg?outside=1`, `${cache}qa%00.jpg`,
    'content://media/external/images/1', 'https://example.test/photo.jpg', 'blob:synthetic', 'invalid%uri']) {
    assert.equal(isOwnedCacheFile(uri, cache), false);
  }
});
