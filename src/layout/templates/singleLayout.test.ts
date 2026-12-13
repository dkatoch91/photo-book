import { describe, it, expect } from 'vitest';
import { SINGLE_MARGIN_SHARE, singleLayout } from './singleLayout';
import { mixedPhotos } from './testPhotos';

const options = { columns: 2, gap: 10 };
const margin = 400 * SINGLE_MARGIN_SHARE;

describe('singleLayout', () => {
  it('centres one photo on the page', () => {
    const [placement] = singleLayout(mixedPhotos(1), 400, 520, options);

    expect(placement.x + placement.width / 2).toBeCloseTo(200);
    expect(placement.y + placement.height / 2).toBeCloseTo(260);
  });

  it('keeps at least the margin from every edge', () => {
    const [placement] = singleLayout(mixedPhotos(1), 400, 520, options);

    expect(placement.x).toBeGreaterThanOrEqual(margin - 1e-9);
    expect(placement.y).toBeGreaterThanOrEqual(margin - 1e-9);
    expect(placement.x + placement.width).toBeLessThanOrEqual(400 - margin + 1e-9);
    expect(placement.y + placement.height).toBeLessThanOrEqual(520 - margin + 1e-9);
  });

  it("keeps the photo's aspect ratio and fills the space inside the margin on one side", () => {
    const [placement] = singleLayout(mixedPhotos(1), 400, 520, options);

    expect(placement.width / placement.height).toBeCloseTo(1200 / 1800);
    expect(placement.height).toBeCloseTo(520 - 2 * margin);
  });

  it('stacks several photos, each centred in its own band', () => {
    const placements = singleLayout(mixedPhotos(3), 400, 520, options);

    placements.forEach((placement) => expect(placement.x + placement.width / 2).toBeCloseTo(200));
    expect(placements[0].y).toBeLessThan(placements[1].y);
    expect(placements[1].y).toBeLessThan(placements[2].y);
  });
});
