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

  it('keeps the crop the same shape as the box', () => {
    const crop = calculateCoverCrop(600, 400, 385, 285);

    expect(crop.sWidth / crop.sHeight).toBeCloseTo(385 / 285);
    expect(crop.sx).toBeCloseTo(600 - (crop.sx + crop.sWidth));
  });
});
