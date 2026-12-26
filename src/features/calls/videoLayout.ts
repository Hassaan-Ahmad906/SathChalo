export type VideoSize = { width: number; height: number };
type Camera = { dimensions?: VideoSize; track?: { mediaStreamTrack?: { getSettings: () => { width?: number; height?: number } } } };
export function videoAspect(size?: { width?: number; height?: number } | null) {
  if (!size || !Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width! < 1 || size.height! < 1 || size.width! > 8192 || size.height! > 8192) return 9 / 16;
  return Math.max(0.25, Math.min(4, size.width! / size.height!));
}
export function cameraAspect(camera?: Camera) {
  try { const settings = camera?.track?.mediaStreamTrack?.getSettings(); if (settings?.width && settings.height) return videoAspect(settings); } catch { /* Declared dimensions remain available. */ }
  return videoAspect(camera?.dimensions);
}
export function fitVideo(bounds: VideoSize, aspect: number) {
  if (!Number.isFinite(bounds.width) || !Number.isFinite(bounds.height) || bounds.width <= 0 || bounds.height <= 0) return { width: 0, height: 0 };
  const ratio = Number.isFinite(aspect) && aspect > 0 ? Math.max(0.25, Math.min(4, aspect)) : 9 / 16;
  const width = Math.min(bounds.width, bounds.height * ratio);
  return { width, height: width / ratio };
}
export function previewVideo(frame: VideoSize, aspect: number) {
  if (frame.width < 180 || frame.height < 140) return null;
  return fitVideo({ width: Math.min(104, frame.width * 0.32), height: frame.height * 0.34 }, aspect);
}
