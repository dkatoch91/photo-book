import { useEffect, useState } from 'react';
import { fetchPhotos } from './api/fetchPhotos';
import type { PhotosResult } from './api/fetchPhotos';

export function usePhotos(count: number): PhotosResult | null {
  const [result, setResult] = useState<PhotosResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPhotos(count, { signal: controller.signal }).then((photos) => {
      if (!controller.signal.aborted) {
        setResult(photos);
      }
    });
    return () => controller.abort();
  }, [count]);

  return result;
}
