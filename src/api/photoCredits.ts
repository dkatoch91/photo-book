export type PhotoSource = 'pixabay' | 'picsum';

const SOURCE_NAMES: Record<PhotoSource, string> = {
  pixabay: 'Pixabay',
  picsum: 'Lorem Picsum',
};

// Picsum serves Unsplash photos and links each credit to its Unsplash page.
const CREDIT_SITES: Record<PhotoSource, string> = {
  pixabay: 'Pixabay',
  picsum: 'Unsplash',
};

export function isPhotoSource(value: unknown): value is PhotoSource {
  return value === 'pixabay' || value === 'picsum';
}

export function creditSiteName(source: PhotoSource): string {
  return CREDIT_SITES[source];
}

export function sourceFooter(photos: ReadonlyArray<{ source: PhotoSource }>): string {
  const sources = [...new Set(photos.map((photo) => photo.source))];
  if (sources.length === 0) {
    return '';
  }
  return `Images from ${sources.map((source) => SOURCE_NAMES[source]).join(' and ')}`;
}
