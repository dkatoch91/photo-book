import type { Photo, Placement } from '../calculateLayout';

export type TemplatePhoto = Photo & { naturalWidth?: number; naturalHeight?: number };
export type LayoutOptions = { columns: number; gap: number };
export type Layout = <T extends TemplatePhoto>(
  photos: T[],
  pageWidth: number,
  pageHeight: number,
  options: LayoutOptions,
) => Placement<T>[];

export function aspectRatioOf({ naturalWidth, naturalHeight }: TemplatePhoto): number {
  return naturalWidth && naturalHeight && naturalWidth > 0 && naturalHeight > 0 ? naturalWidth / naturalHeight : 1;
}

export function fitInside(aspectRatio: number, maxWidth: number, maxHeight: number): { width: number; height: number } {
  const width = Math.min(maxWidth, maxHeight * aspectRatio);
  return { width, height: width / aspectRatio };
}

export function assertRoomForPhotos(gap: number, width: number, height: number): void {
  if (width <= 0 || height <= 0) {
    throw new Error(
      `Gap of ${gap}px is too large: photos would be ${Math.round(width)}px wide and ${Math.round(height)}px tall. ` +
        'Use a smaller gap, fewer photos per page, or another template.',
    );
  }
}
