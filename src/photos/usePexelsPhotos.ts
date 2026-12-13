import { useEffect, useState } from 'react';
import { loadPhotos } from './loadPhotos';
import type { LoadedImage, LoadedPhoto } from './loadPhotos';
import { PEXELS_PHOTO_IDS, pexelsImageUrl } from './pexels';

export type PexelsPhoto = LoadedPhoto<HTMLImageElement>;

export type PexelsPhotosState =
  | { status: 'loading' }
  | { status: 'done'; photos: PexelsPhoto[]; failedIds: string[] };

function loadImageElement(url: string): Promise<LoadedImage<HTMLImageElement>> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({ image, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight });
    image.onerror = () => reject(new Error(`Could not load ${url}`));
    image.src = url;
  });
}

const PHOTOS_TO_LOAD = PEXELS_PHOTO_IDS.map((id) => ({ id, url: pexelsImageUrl(id) }));

export function usePexelsPhotos(): PexelsPhotosState {
  const [state, setState] = useState<PexelsPhotosState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    loadPhotos(PHOTOS_TO_LOAD, loadImageElement).then(({ loaded, failedIds }) => {
      if (failedIds.length > 0) {
        console.warn(`Skipped Pexels photos that could not be loaded: ${failedIds.join(', ')}`);
      }
      if (!cancelled) {
        setState({ status: 'done', photos: loaded, failedIds });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
