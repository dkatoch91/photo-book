import { describe, it, expect } from 'vitest';
import { calculateCoverCrop } from './calculateCoverCrop';

describe('calculateCoverCrop', () => {
  it('crops the sides of a wide image placed in a tall box', () => {
    expect(calculateCoverCrop(600, 400, 100, 200)).toEqual({
      sx: 200,
      sy: 0,
      sWidth: 200,
      sHeight: 400,
    });
  });

  it('crops the top and bottom of a tall image placed in a wide box', () => {
    expect(calculateCoverCrop(400, 600, 200, 100)).toEqual({
      sx: 0,
      sy: 200,
      sWidth: 400,
      sHeight: 200,
    });
  });

  it('uses the whole image when it has the same shape as the box', () => {
    expect(calculateCoverCrop(600, 400, 300, 200)).toEqual({
      sx: 0,
      sy: 0,
      sWidth: 600,
      sHeight: 400,
    });
  });

  it('crops a small image that must be scaled up to fill a larger box', () => {
    expect(calculateCoverCrop(60, 40, 300, 100)).toEqual({
      sx: 0,
      sy: 10,
      sWidth: 60,
      sHeight: 20,
    });
  });

  describe('with mixed portrait and landscape photos (Pexels w=1260 sizes)', () => {
    const portrait = { width: 1260, height: 1890 };
    const landscape = { width: 1260, height: 840 };
    const landscapeCell = { width: 355, height: 255 };
    const portraitCell = { width: 172.5, height: 255 };

    it('crops the top and bottom of a portrait photo in a landscape cell', () => {
      const crop = calculateCoverCrop(portrait.width, portrait.height, landscapeCell.width, landscapeCell.height);

      expect(crop.sx).toBe(0);
      expect(crop.sWidth).toBe(1260);
      expect(crop.sHeight).toBeCloseTo((1260 * 255) / 355);
      expect(crop.sy).toBeCloseTo((1890 - crop.sHeight) / 2);
    });

    it('crops the sides of a landscape photo in a portrait cell', () => {
      const crop = calculateCoverCrop(landscape.width, landscape.height, portraitCell.width, portraitCell.height);

      expect(crop.sy).toBe(0);
      expect(crop.sHeight).toBe(840);
      expect(crop.sWidth).toBeCloseTo((840 * 172.5) / 255);
      expect(crop.sx).toBeCloseTo((1260 - crop.sWidth) / 2);
    });

    it.each([
      ['portrait', portrait, landscapeCell],
      ['portrait', portrait, portraitCell],
      ['landscape', landscape, landscapeCell],
      ['landscape', landscape, portraitCell],
    ])('keeps a %s crop inside the photo, centred and the shape of the cell', (_, image, cell) => {
      const crop = calculateCoverCrop(image.width, image.height, cell.width, cell.height);

      expect(crop.sx).toBeGreaterThanOrEqual(0);
      expect(crop.sy).toBeGreaterThanOrEqual(0);
      expect(crop.sx + crop.sWidth).toBeLessThanOrEqual(image.width + 1e-9);
      expect(crop.sy + crop.sHeight).toBeLessThanOrEqual(image.height + 1e-9);
      expect(crop.sx).toBeCloseTo(image.width - (crop.sx + crop.sWidth));
      expect(crop.sy).toBeCloseTo(image.height - (crop.sy + crop.sHeight));
      expect(crop.sWidth / crop.sHeight).toBeCloseTo(cell.width / cell.height);
    });
  });

  it('keeps the crop the same shape as the box', () => {
    const crop = calculateCoverCrop(600, 400, 385, 285);

    expect(crop.sWidth / crop.sHeight).toBeCloseTo(385 / 285);
    expect(crop.sx).toBeCloseTo(600 - (crop.sx + crop.sWidth));
  });
});
