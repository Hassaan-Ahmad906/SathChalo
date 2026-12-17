import { Directory, File, Paths } from 'expo-file-system';
import { isOwnedCacheFile } from './cacheOwnership';

let prepared = false;

/** Run before mounting application flows, never while a private photo draft is active. */
export async function preparePhotoCache() {
  if (prepared) return;
  for (const folder of ['ImagePicker', 'ImageManipulator']) {
    const directory = new Directory(Paths.cache, folder);
    if (!directory.exists) continue;
    for (const entry of directory.list()) {
      // Only the two known SDK temp directories; no recursive deletion or gallery access.
      if (!(entry instanceof File) || !isOwnedCacheFile(entry.uri, directory.uri)
        || !isOwnedCacheFile(entry.uri, Paths.cache.uri)) throw new Error('Temporary photo cleanup is unavailable.');
      if (entry.exists) entry.delete();
    }
  }
  prepared = true;
}
