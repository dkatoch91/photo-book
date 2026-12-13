import { describe, it, expect } from 'vitest';
import { calculateLayout } from './calculateLayout';
import { findPhotoAtPoint } from './findPhotoAtPoint';
import { LAYOUT_TEMPLATES, TEMPLATE_NAMES } from './templates/layoutTemplates';

const fourPhotos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

describe('findPhotoAtPoint', () => {
  // 800x600 page, gap 10: photos at x 10..395 / 405..790, y 10..295 / 305..590
  const placements = calculateLayout(fourPhotos, 800, 600, 2, 10);

  it('finds the photo whose centre was clicked', () => {
    expect(findPhotoAtPoint(placements, 200, 150)).toBe(0);
    expect(findPhotoAtPoint(placements, 600, 150)).toBe(1);
    expect(findPhotoAtPoint(placements, 200, 450)).toBe(2);
    expect(findPhotoAtPoint(placements, 600, 450)).toBe(3);
  });

  it('returns null for a click in the gap between photos', () => {
    expect(findPhotoAtPoint(placements, 400, 150)).toBeNull();
    expect(findPhotoAtPoint(placements, 200, 300)).toBeNull();
  });

  it('returns null for a click in the gap at the page margin', () => {
    expect(findPhotoAtPoint(placements, 5, 5)).toBeNull();
  });

  it('counts a click exactly on a photo edge as inside the photo', () => {
    expect(findPhotoAtPoint(placements, 10, 10)).toBe(0);
    expect(findPhotoAtPoint(placements, 395, 295)).toBe(0);
    expect(findPhotoAtPoint(placements, 405, 150)).toBe(1);
  });

  it('returns null just outside a photo edge', () => {
    expect(findPhotoAtPoint(placements, 395.01, 150)).toBeNull();
    expect(findPhotoAtPoint(placements, 9.99, 150)).toBeNull();
  });

  it('returns null for a click outside the page', () => {
    expect(findPhotoAtPoint(placements, -20, 150)).toBeNull();
    expect(findPhotoAtPoint(placements, 900, 150)).toBeNull();
    expect(findPhotoAtPoint(placements, 200, 700)).toBeNull();
  });

  it('gives a shared edge to the earlier photo when there is no gap', () => {
    const touching = calculateLayout(fourPhotos, 800, 600, 2, 0);

    expect(findPhotoAtPoint(touching, 400, 150)).toBe(0);
  });

  it('returns null when there are no photos', () => {
    expect(findPhotoAtPoint([], 100, 100)).toBeNull();
  });
});

describe('findPhotoAtPoint with layout templates', () => {
  const photos = [
    { id: '1', naturalWidth: 1200, naturalHeight: 1800 },
    { id: '2', naturalWidth: 1200, naturalHeight: 800 },
    { id: '3', naturalWidth: 1200, naturalHeight: 1800 },
    { id: '4', naturalWidth: 1200, naturalHeight: 800 },
  ];

  describe.each(TEMPLATE_NAMES)('%s', (name) => {
    const placements = LAYOUT_TEMPLATES[name](photos, 400, 520, { columns: 2, gap: 10 });

    it('finds each photo from a click at its centre', () => {
      placements.forEach((placement, index) => {
        expect(findPhotoAtPoint(placements, placement.x + placement.width / 2, placement.y + placement.height / 2)).toBe(
          index,
        );
      });
    });

    it('finds nothing in the page margin', () => {
      expect(findPhotoAtPoint(placements, 2, 2)).toBeNull();
    });
  });
});
