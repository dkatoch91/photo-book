export type LoadedImage<I> = { image: I; naturalWidth: number; naturalHeight: number };
export type ImageLoader<I> = (url: string) => Promise<LoadedImage<I>>;
export type LoadedPhoto<I> = { id: string; url: string } & LoadedImage<I>;

type PhotoToLoad = { id: string; url: string };

function hasSize({ naturalWidth, naturalHeight }: LoadedImage<unknown>): boolean {
  return naturalWidth > 0 && naturalHeight > 0;
}

export async function loadPhotos<I>(
  photos: readonly PhotoToLoad[],
  loadImage: ImageLoader<I>,
): Promise<{ loaded: LoadedPhoto<I>[]; failedIds: string[] }> {
  const results = await Promise.allSettled(photos.map((photo) => loadImage(photo.url)));

  const loaded: LoadedPhoto<I>[] = [];
  const failedIds: string[] = [];
  results.forEach((result, index) => {
    const photo = photos[index];
    if (result.status === 'fulfilled' && hasSize(result.value)) {
      loaded.push({ ...photo, ...result.value });
    } else {
      failedIds.push(photo.id);
    }
  });
  return { loaded, failedIds };
}
