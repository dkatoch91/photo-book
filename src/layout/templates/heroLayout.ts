import { assertRoomForPhotos } from './layoutTemplate';
import type { Layout } from './layoutTemplate';

export const HERO_SHARE = 0.62;

export const heroLayout: Layout = (photos, pageWidth, pageHeight, { gap }) => {
  const [hero, ...rest] = photos;
  if (hero === undefined) {
    return [];
  }
  const contentWidth = pageWidth - 2 * gap;
  const contentHeight = pageHeight - 2 * gap;
  if (rest.length === 0) {
    assertRoomForPhotos(gap, contentWidth, contentHeight);
    return [{ ...hero, x: gap, y: gap, width: contentWidth, height: contentHeight }];
  }

  const heroHeight = (contentHeight - gap) * HERO_SHARE;
  const rowHeight = contentHeight - gap - heroHeight;
  const cellWidth = (contentWidth - gap * (rest.length - 1)) / rest.length;
  assertRoomForPhotos(gap, cellWidth, rowHeight);
  const rowTop = gap + heroHeight + gap;

  return [
    { ...hero, x: gap, y: gap, width: contentWidth, height: heroHeight },
    ...rest.map((photo, i) => ({ ...photo, x: gap + i * (cellWidth + gap), y: rowTop, width: cellWidth, height: rowHeight })),
  ];
};
