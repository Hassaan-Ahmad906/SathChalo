const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function loadModule(filename, dependencies = {}) {
  const source = readFileSync(resolve(__dirname, '../../', filename), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const result = {};
  new Function('exports', 'require', compiled)(result, (name) => {
    if (!(name in dependencies)) throw new Error('Unexpected cleanup dependency');
    return dependencies[name];
  });
  return result;
}
const ownership = loadModule('src/lib/privacy/cacheOwnership.ts');
const cache = 'file:///data/user/0/pk.edu.sathchalo.app/cache/';
function fixture() {
  const removed = [], listed = [], directories = new Map();
  let failDeletion = false;
  class File {
    constructor(uri) { this.uri = uri; this.exists = true; }
    delete() { if (failDeletion) throw new Error('Synthetic I/O failure'); removed.push(this.uri); this.exists = false; }
  }
  class Directory {
    constructor(parent, name) { this.uri = name ? parent.uri + name + '/' : parent; }
    get exists() { return directories.has(this.uri); }
    list() { listed.push(this.uri); return directories.get(this.uri); }
  }
  const { preparePhotoCache } = loadModule('src/lib/privacy/photoCache.ts', {
    'expo-file-system': { File, Directory, Paths: { cache: { uri: cache } } },
    './cacheOwnership': ownership,
  });
  return { File, Directory, directories, removed, listed, preparePhotoCache, failDeletion: (value) => { failDeletion = value; } };
}

test('startup removes only owned SDK photo-cache files and runs once per process', async () => {
  const f = fixture();
  const picker = new f.File(cache + 'ImagePicker/synthetic.jpg'), image = new f.File(cache + 'ImageManipulator/synthetic.jpg');
  f.directories.set(cache + 'ImagePicker/', [picker]); f.directories.set(cache + 'ImageManipulator/', [image]);
  f.directories.set(cache + 'other-cache/', [new f.File(cache + 'other-cache/keep.jpg')]);
  await f.preparePhotoCache();
  assert.deepEqual(f.removed, [picker.uri, image.uri]);
  assert.deepEqual(f.listed, [cache + 'ImagePicker/', cache + 'ImageManipulator/']);
  await f.preparePhotoCache();
  assert.equal(f.listed.length, 2);
});

test('outside paths and unexpected directories fail closed without recursive or external deletion', async () => {
  for (const outside of ['file:///sdcard/Pictures/original.jpg', cache + 'other-cache/keep.jpg', cache + 'ImagePicker-other/keep.jpg', cache + 'ImagePicker/%2e%2e/keep.jpg']) {
    const f = fixture(); f.directories.set(cache + 'ImagePicker/', [new f.File(outside)]);
    await assert.rejects(f.preparePhotoCache()); assert.deepEqual(f.removed, []);
  }
  const f = fixture(); f.directories.set(cache + 'ImagePicker/', [new f.Directory(cache + 'ImagePicker/nested/')]);
  await assert.rejects(f.preparePhotoCache()); assert.deepEqual(f.removed, []);
});

test('failed cleanup remains retryable; missing directories are harmless', async () => {
  const f = fixture(); const photo = new f.File(cache + 'ImagePicker/synthetic.jpg');
  f.directories.set(cache + 'ImagePicker/', [photo]); f.failDeletion(true);
  await assert.rejects(f.preparePhotoCache()); assert.equal(photo.exists, true);
  f.failDeletion(false); await f.preparePhotoCache(); assert.deepEqual(f.removed, [photo.uri]);
  const empty = fixture(); await empty.preparePhotoCache(); assert.deepEqual(empty.removed, []);
});
