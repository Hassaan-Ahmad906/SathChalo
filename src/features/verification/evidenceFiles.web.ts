import * as ImagePicker from 'expo-image-picker';
import { EvidenceInputError, type EvidencePhoto } from './evidenceTypes';

export function evidenceUploadBlob(photo: EvidencePhoto): Blob {
  if (!photo.blob || photo.blob.size !== photo.size || photo.size < 1 || photo.size > 500000) throw new EvidenceInputError('Choose the document photo again.');
  return photo.blob;
}

export function disposeEvidence(photo: EvidencePhoto) {
  for (const uri of photo.ownedUris ?? []) if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
}
export async function chooseEvidence(source: 'camera' | 'library'): Promise<EvidencePhoto | null> {
  const picker = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await picker({ mediaTypes: ['images'], allowsEditing: false, quality: 1, exif: false, base64: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset?.file) throw new EvidenceInputError('The photo could not be opened. Please choose another.');
  let image: ImageBitmap | undefined;
  try {
    if (asset.file.size > 20000000 || (asset.width * asset.height) > 25000000) throw new EvidenceInputError('Choose a photo smaller than 20 MB and 25 megapixels.');
    image = await createImageBitmap(asset.file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
    if (!context) throw new EvidenceInputError('Photo processing is unavailable in this browser.');
    for (let attempt = 0; attempt < 5; attempt++) {
      canvas.width = Math.floor(image.width * scale * 0.8 ** attempt); canvas.height = Math.floor(image.height * scale * 0.8 ** attempt);
      if (Math.min(canvas.width, canvas.height) < 200) throw new EvidenceInputError('Use a clearer photo with at least 200 pixels on each side.');
      context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
      if (blob && blob.size > 0 && blob.size <= 300000) {
        const uri = URL.createObjectURL(blob);
        return { uri, width: canvas.width, height: canvas.height, size: blob.size, blob, ownedUris: [uri] };
      }
    }
    throw new EvidenceInputError('This photo could not be compressed clearly. Choose another photo.');
  } finally {
    image?.close();
    if (asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri);
  }
}
