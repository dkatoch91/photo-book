import { useCallback, useEffect, useState } from 'react';
import { PEXELS_PHOTO_IDS, pexelsImageUrl } from './pexels';
import { toBookPhotos } from './bookPhotos';
import type { BookPhoto, PhotoLoad, PhotoSource } from './bookPhotos';

const PHOTO_SOURCES: PhotoSource[] = PEXELS_PHOTO_IDS.map((id) => ({ id, url: pexelsImageUrl(id) }));

function loadImageElement(url: string): Promise<PhotoLoad> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve(
        image.naturalWidth > 0 && image.naturalHeight > 0
          ? { status: 'loaded', image, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight }
          : { status: 'failed' },
      );
    image.onerror = () => resolve({ status: 'failed' });
    image.src = url;
  });
}

export function usePexelsPhotos(): { photos: BookPhoto[]; retryPhoto: (photoId: string) => void } {
  const [loads, setLoads] = useState<Record<string, PhotoLoad>>({});

  const load = useCallback((source: PhotoSource) => {
    loadImageElement(source.url).then((result) => {
      if (result.status === 'failed') {
        console.warn(`Could not load Pexels photo ${source.id}`);
      }
      setLoads((current) => ({ ...current, [source.id]: result }));
    });
  }, []);

  useEffect(() => {
    PHOTO_SOURCES.forEach(load);
  }, [load]);

  const retryPhoto = (photoId: string) => {
    const source = PHOTO_SOURCES.find(({ id }) => id === photoId);
    if (source) {
      setLoads((current) => ({ ...current, [photoId]: { status: 'loading' } }));
      load(source);
    }
  };

  return { photos: toBookPhotos(PHOTO_SOURCES, loads), retryPhoto };
}
