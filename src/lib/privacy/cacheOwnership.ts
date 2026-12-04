/** Photo cleanup is limited to SDK-generated files inside this app's cache. */
export function isOwnedCacheFile(uri: string, cacheUri: string) {
  try {
    const target = new URL(uri), cache = new URL(cacheUri);
    const path = decodeURIComponent(target.pathname), root = decodeURIComponent(cache.pathname);
    const prefix = root.endsWith('/') ? root : `${root}/`;
    return target.protocol === 'file:' && cache.protocol === 'file:' && target.host === cache.host
      && !target.search && !target.hash && path.startsWith(prefix) && path.length > prefix.length
      && !path.endsWith('/') && !path.split('/').includes('..') && !path.includes('\0');
  } catch { return false; }
}
