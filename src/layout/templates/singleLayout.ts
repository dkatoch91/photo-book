import { aspectRatioOf, assertRoomForPhotos, fitInside } from './layoutTemplate';
import type { Layout } from './layoutTemplate';

export const SINGLE_MARGIN_SHARE = 0.08;

export const singleLayout: Layout = (photos, pageWidth, pageHeight, { gap }) => {
  if (photos.length === 0) {
    return [];
  }
  const margin = Math.max(gap, Math.min(pageWidth, pageHeight) * SINGLE_MARGIN_SHARE);
  const bandWidth = pageWidth - 2 * margin;
  const bandHeight = (pageHeight - 2 * margin - gap * (photos.length - 1)) / photos.length;
  assertRoomForPhotos(gap, bandWidth, bandHeight);

  return photos.map((photo, i) => {
    const bandTop = margin + i * (bandHeight + gap);
    const { width, height } = fitInside(aspectRatioOf(photo), bandWidth, bandHeight);
    return {
      ...photo,
      x: margin + (bandWidth - width) / 2,
      y: bandTop + (bandHeight - height) / 2,
      width,
      height,
    };
  });
};
