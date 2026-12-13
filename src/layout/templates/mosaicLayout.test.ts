import { describe, it, expect } from 'vitest';
import { mosaicLayout } from './mosaicLayout';
import { landscapePhotos, mixedPhotos } from './testPhotos';
import type { Placement } from '../calculateLayout';
import type { TemplatePhoto } from './layoutTemplate';

const options = { columns: 2, gap: 10 };

function rowsOf(placements: Placement<TemplatePhoto>[]): Placement<TemplatePhoto>[][] {
  const rows = new Map<number, Placement<TemplatePhoto>[]>();
  placements.forEach((placement) => {
    const key = Math.round(placement.y * 1000);
    rows.set(key, [...(rows.get(key) ?? []), placement]);
  });
  return [...rows.values()];
}

describe('mosaicLayout', () => {
  it("keeps each photo's aspect ratio", () => {
    const photos = mixedPhotos(7);

    mosaicLayout(photos, 400, 520, options).forEach((placement, i) => {
      expect(placement.width / placement.height).toBeCloseTo(photos[i].naturalWidth! / photos[i].naturalHeight!);
    });
  });

  it('gives every photo in a row the same height', () => {
    rowsOf(mosaicLayout(mixedPhotos(8), 400, 520, options)).forEach((row) => {
      row.forEach((placement) => expect(placement.height).toBeCloseTo(row[0].height));
    });
  });

  it('fills the page width in every row when the photos fit by height', () => {
    const rows = rowsOf(mosaicLayout(landscapePhotos(6), 400, 520, options));

    expect(rows.length).toBeGreaterThan(1);
    rows.forEach((row) => {
      expect(row[0].x).toBeCloseTo(10);
      expect(row[row.length - 1].x + row[row.length - 1].width).toBeCloseTo(390);
    });
  });

  it('keeps the photo order, left to right and top to bottom', () => {
    const placements = mosaicLayout(mixedPhotos(6), 400, 520, options);

    placements.slice(1).forEach((placement, i) => {
      const previous = placements[i];
      const sameRow = Math.abs(placement.y - previous.y) < 1e-6;
      expect(sameRow ? placement.x > previous.x : placement.y > previous.y).toBe(true);
    });
  });

  it('treats a photo with no size as square', () => {
    const [placement] = mosaicLayout([{ id: 'x' }], 400, 520, options);

    expect(placement.width).toBeCloseTo(placement.height);
  });

  it('shrinks and centres a too-tall row instead of running off the page', () => {
    const [placement] = mosaicLayout([{ id: 'tall', naturalWidth: 100, naturalHeight: 1000 }], 400, 520, options);

    expect(placement.height).toBeCloseTo(500);
    expect(placement.x + placement.width / 2).toBeCloseTo(200);
  });
});
