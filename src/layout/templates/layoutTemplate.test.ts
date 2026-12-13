import { describe, it, expect } from 'vitest';
import { aspectRatioOf, assertRoomForPhotos, fitInside } from './layoutTemplate';

describe('aspectRatioOf', () => {
  it('divides width by height', () => {
    expect(aspectRatioOf({ id: '1', naturalWidth: 1200, naturalHeight: 800 })).toBe(1.5);
  });

  it.each([
    ['no size', {}],
    ['a zero width', { naturalWidth: 0, naturalHeight: 800 }],
    ['a zero height', { naturalWidth: 1200, naturalHeight: 0 }],
    ['a negative size', { naturalWidth: -1, naturalHeight: 800 }],
  ])('treats a photo with %s as square', (_, size) => {
    expect(aspectRatioOf({ id: '1', ...size })).toBe(1);
  });
});

describe('fitInside', () => {
  it('fits a wide photo to the width', () => {
    expect(fitInside(2, 100, 100)).toEqual({ width: 100, height: 50 });
  });

  it('fits a tall photo to the height', () => {
    expect(fitInside(0.5, 100, 100)).toEqual({ width: 50, height: 100 });
  });

  it('fills a box of the same shape exactly', () => {
    expect(fitInside(1.5, 150, 100)).toEqual({ width: 150, height: 100 });
  });
});

describe('assertRoomForPhotos', () => {
  it('accepts a positive size', () => {
    expect(() => assertRoomForPhotos(10, 1, 1)).not.toThrow();
  });

  it.each([
    [0, 10],
    [10, 0],
    [-5, 10],
  ])('rejects %i x %i with a message naming the gap', (width, height) => {
    expect(() => assertRoomForPhotos(40, width, height)).toThrow('Gap of 40px is too large');
  });
});
