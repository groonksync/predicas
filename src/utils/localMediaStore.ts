const DB_NAME = 'predicas_local_media_v1';
const STORE_NAME = 'media_blobs';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalMedia(key: string, blob: Blob): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalMediaBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteLocalMedia(key: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignorar si ya fue eliminado
  }
}

export type VideoPlatform = 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'local' | 'web';

export function detectVideoPlatform(url: string, isLocal?: boolean): VideoPlatform {
  if (isLocal) return 'local';
  const u = (url || '').toLowerCase();
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('tiktok.com')) return 'tiktok';
  if (u.includes('instagram.com')) return 'instagram';
  if (u.includes('facebook.com') || u.includes('fb.watch')) return 'facebook';
  return 'web';
}

export function isVerticalVideoUrl(url: string): boolean {
  const u = (url || '').toLowerCase();
  return (
    u.includes('youtube.com/shorts/') ||
    u.includes('tiktok.com') ||
    u.includes('instagram.com/reel/') ||
    u.includes('instagram.com/reels/')
  );
}

export function getYouTubeId(url: string): string | null {
  try {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) {
      return url.split('v=')[1]?.split('&')[0] || null;
    }
    if (url.includes('youtu.be/')) {
      return url.split('youtu.be/')[1]?.split('?')[0] || null;
    }
    if (url.includes('youtube.com/embed/')) {
      return url.split('youtube.com/embed/')[1]?.split('?')[0] || null;
    }
    if (url.includes('youtube.com/shorts/')) {
      return url.split('youtube.com/shorts/')[1]?.split('?')[0] || null;
    }
    return null;
  } catch {
    return null;
  }
}

export function getYouTubeThumbnail(url: string): string | null {
  const id = getYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/maxresdefault.jpg` : null;
}

export function getYouTubeEmbedUrl(url: string): string | null {
  const id = getYouTubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1` : null;
}

export function getTikTokId(url: string): string | null {
  const match = url.match(/\/video\/(\d+)/);
  return match ? match[1] : null;
}

export function getInstagramCode(url: string): string | null {
  const match = url.match(/instagram\.com\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : null;
}

export function getVideoEmbedInfo(url: string): {
  platform: VideoPlatform;
  embedUrl: string | null;
  vertical: boolean;
} {
  const platform = detectVideoPlatform(url);
  const vertical = isVerticalVideoUrl(url);
  if (platform === 'youtube') {
    return { platform, embedUrl: getYouTubeEmbedUrl(url), vertical };
  }
  if (platform === 'tiktok') {
    const id = getTikTokId(url);
    return {
      platform,
      embedUrl: id ? `https://www.tiktok.com/embed/v2/${id}` : null,
      vertical: true,
    };
  }
  if (platform === 'instagram') {
    const code = getInstagramCode(url);
    return {
      platform,
      embedUrl: code ? `https://www.instagram.com/p/${code}/embed` : null,
      vertical: true,
    };
  }
  if (platform === 'facebook') {
    return {
      platform,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=720`,
      vertical,
    };
  }
  return { platform, embedUrl: null, vertical };
}

// Captura un fotograma del video local como carátula (JPEG comprimido)
export function captureVideoThumbnail(file: Blob): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.remove();
    };

    const failTimer = setTimeout(() => {
      cleanup();
      resolve('');
    }, 6000);

    video.onloadedmetadata = () => {
      const seekTime = video.duration && isFinite(video.duration)
        ? Math.min(1.2, Math.max(0.1, video.duration * 0.15))
        : 0.2;
      try {
        video.currentTime = seekTime;
      } catch {
        clearTimeout(failTimer);
        cleanup();
        resolve('');
      }
    };

    video.onseeked = () => {
      try {
        const w = 640;
        const ratio = video.videoHeight && video.videoWidth
          ? video.videoHeight / video.videoWidth
          : 9 / 16;
        const h = Math.round(w * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          clearTimeout(failTimer);
          cleanup();
          resolve(dataUrl);
          return;
        }
      } catch {
        // Fallback sin carátula
      }
      clearTimeout(failTimer);
      cleanup();
      resolve('');
    };

    video.onerror = () => {
      clearTimeout(failTimer);
      cleanup();
      resolve('');
    };
  });
}
