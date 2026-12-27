import type { VideoTrack } from 'livekit-client';
import { fitVideo, previewVideo, type VideoSize } from './videoLayout';

/** Own only this view's attachment; never detach another media consumer. */
export function attachVideo(track: Pick<VideoTrack, 'attach' | 'detach'>, host: HTMLElement, local: boolean, onSize: (size: VideoSize) => void) {
  const video = document.createElement('video'); track.attach(video);
  video.autoplay = true; video.muted = true; video.setAttribute('playsinline', '');
  video.style.cssText = 'position:absolute;object-fit:contain;background:#081C19;';
  if (local) { video.style.borderRadius = '12px'; video.style.transform = 'scaleX(-1)'; video.style.outline = '2px solid #91E3CC'; }
  const measure = () => { if (video.videoWidth && video.videoHeight) onSize({ width: video.videoWidth, height: video.videoHeight }); };
  video.addEventListener('loadedmetadata', measure); video.addEventListener('resize', measure);
  host.append(video); measure(); void video.play().catch(() => {});
  return { video, dispose() { video.removeEventListener('loadedmetadata', measure); video.removeEventListener('resize', measure); track.detach(video); video.pause(); video.srcObject = null; video.remove(); } };
}

export function layoutVideos(host: HTMLElement, remote: HTMLVideoElement | undefined, local: HTMLVideoElement | undefined, bounds: VideoSize, remoteAspect: number, localAspect: number) {
  const frame = fitVideo(bounds, remoteAspect), preview = previewVideo(frame, localAspect);
  Object.assign(host.style, { width: `${frame.width}px`, height: `${frame.height}px` });
  if (remote) Object.assign(remote.style, { inset: '0', width: '100%', height: '100%' });
  if (local) Object.assign(local.style, { display: preview ? 'block' : 'none', bottom: '10px', right: '10px', width: `${preview?.width ?? 0}px`, height: `${preview?.height ?? 0}px` });
}
