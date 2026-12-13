export type PhotoSource = { id: string; url: string };
export type PhotoLoad<I = HTMLImageElement> =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; image: I; naturalWidth: number; naturalHeight: number };
export type BookPhoto<I = HTMLImageElement> = PhotoSource & PhotoLoad<I>;
export type PhotoStatus = PhotoLoad['status'];

const LOADING: PhotoLoad<never> = { status: 'loading' };

export function toBookPhotos<I>(sources: readonly PhotoSource[], loads: Record<string, PhotoLoad<I>>): BookPhoto<I>[] {
  return sources.map((source) => ({ ...source, ...(loads[source.id] ?? LOADING) }));
}

export function adjacentLoadedIndex<I>(photos: readonly BookPhoto<I>[], fromIndex: number, step: 1 | -1): number | null {
  if (fromIndex < 0 || fromIndex >= photos.length) {
    return null;
  }
  for (let index = fromIndex + step; index >= 0 && index < photos.length; index += step) {
    if (photos[index].status === 'loaded') {
      return index;
    }
  }
  return null;
}

export function arrangeByIds<T extends { id: string }>(photos: readonly T[], order: readonly string[]): T[] {
  const byId = new Map(photos.map((photo) => [photo.id, photo]));
  const arranged = order.flatMap((id) => byId.get(id) ?? []);
  const placed = new Set(arranged.map(({ id }) => id));
  return [...arranged, ...photos.filter(({ id }) => !placed.has(id))];
}
