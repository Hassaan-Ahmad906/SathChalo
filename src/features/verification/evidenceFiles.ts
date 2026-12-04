import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import { EvidenceInputError, type EvidencePhoto } from './evidenceTypes';
import { isOwnedCacheFile } from '@/lib/privacy/cacheOwnership';

function cacheOwned(uri: string) {
  return isOwnedCacheFile(uri, Paths.cache.uri);
}
export function evidenceUploadBlob(photo: EvidencePhoto): Blob {
  if (!cacheOwned(photo.uri)) throw new EvidenceInputError('Choose the document photo again.');
  const file = new File(photo.uri);
  if (!file.exists || file.size !== photo.size || file.size < 1 || file.size > 500000) throw new EvidenceInputError('Choose the document photo again.');
  // Expo 58 fetch reads File.bytes(); a URI-only RN FormData part is unsupported.
  return file;
}
export function disposeEvidence(photo: EvidencePhoto) {
  for (const uri of new Set(photo.ownedUris ?? [])) {
    if (cacheOwned(uri)) { try { const file = new File(uri); if (file.exists) file.delete(); } catch { /* App cache expiry remains the fallback. */ } }
  }
}
export async function chooseEvidence(source: 'camera' | 'library'): Promise<EvidencePhoto | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new EvidenceInputError('Camera access is unavailable. Choose a photo instead, or enable camera access in Android settings.');
  }
  const picker = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await picker({ mediaTypes: ['images'], allowsEditing: false, quality: 1, exif: false, base64: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  const ownedUris: string[] = cacheOwned(asset.uri) ? [asset.uri] : [];
  const contexts: ReturnType<typeof ImageManipulator.manipulate>[] = [];
  const images: Awaited<ReturnType<typeof contexts[number]['renderAsync']>>[] = [];
  try {
    if ((asset.fileSize ?? 0) > 20000000) throw new EvidenceInputError('Choose a photo smaller than 20 MB.');
    let context = ImageManipulator.manipulate(asset.uri, { maxWidth: 1200, maxHeight: 1200 }); contexts.push(context);
    let image = await context.renderAsync(); images.push(image);
    for (let attempt = 0; attempt < 5; attempt++) {
      if (Math.min(image.width, image.height) < 200) throw new EvidenceInputError('Use a clearer photo with at least 200 pixels on each side.');
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: false });
      if (cacheOwned(saved.uri)) ownedUris.push(saved.uri);
      const size = new File(saved.uri).size;
      if (size > 0 && size <= 300000) return { uri: saved.uri, width: image.width, height: image.height, size, ownedUris };
      context = ImageManipulator.manipulate(image); contexts.push(context);
      context.resize({ width: Math.floor(image.width * 0.8), height: Math.floor(image.height * 0.8) });
      image = await context.renderAsync(); images.push(image);
    }
    throw new EvidenceInputError('This photo could not be compressed clearly. Choose another photo.');
  } catch (error) {
    disposeEvidence({ uri: '', width: 0, height: 0, size: 0, ownedUris });
    throw error instanceof EvidenceInputError ? error : new EvidenceInputError('The photo could not be opened. Please choose another.');
  } finally { for (const image of images) image.release(); for (const context of contexts) context.release(); }
}
