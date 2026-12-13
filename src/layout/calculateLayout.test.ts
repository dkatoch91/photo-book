import { describe, it, expect } from 'vitest';
import { calculateLayout } from './calculateLayout';

describe('calculateLayout', () => {
  it('places 4 photos in a 2x2 grid on an 800x600 page', () => {
    const photos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    const result = calculateLayout(photos, 800, 600, 2);

    expect(result[0]).toEqual({ id: 'a', x: 0, y: 0, width: 400, height: 300 });
    expect(result[1]).toEqual({ id: 'b', x: 400, y: 0, width: 400, height: 300 });
    expect(result[2]).toEqual({ id: 'c', x: 0, y: 300, width: 400, height: 300 });
    expect(result[3]).toEqual({ id: 'd', x: 400, y: 300, width: 400, height: 300 });
  });

  it('centers a lone photo in the last row (5 photos, 2 columns)', () => {
    const photos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }];
    const result = calculateLayout(photos, 800, 600, 2);

    expect(result[4]).toEqual({ id: 'e', x: 200, y: 400, width: 400, height: 200 });
  });

  it('carries each photo url through to its placement', () => {
    const photos = [{ id: 'a', url: 'https://example.com/a.jpg' }, { id: 'b' }];
    const result = calculateLayout(photos, 800, 600, 2);

    expect(result[0].url).toBe('https://example.com/a.jpg');
    expect(result[1]).not.toHaveProperty('url');
  });

  it('carries any extra photo fields through to the placement', () => {
    const photos = [{ id: 'a', alt: 'A family', creditName: 'Sam' }];
    const [placement] = calculateLayout(photos, 800, 600, 1);

    expect(placement).toEqual({ id: 'a', alt: 'A family', creditName: 'Sam', x: 0, y: 0, width: 800, height: 600 });
    expect(placement.creditName).toBe('Sam');
  });

  describe('with gap = 0', () => {
    it('matches the no-gap layout', () => {
      const photos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }];

      expect(calculateLayout(photos, 800, 600, 2, 0)).toEqual(
        calculateLayout(photos, 800, 600, 2),
      );
    });

    it('fills the page edge to edge in a 2x2 grid', () => {
      const photos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
      const result = calculateLayout(photos, 800, 600, 2, 0);

      expect(result[0]).toEqual({ id: 'a', x: 0, y: 0, width: 400, height: 300 });
      expect(result[3]).toEqual({ id: 'd', x: 400, y: 300, width: 400, height: 300 });
    });
  });

  describe('with gap = 10', () => {
    it('spaces photos apart and from the page edges in a 2x2 grid', () => {
      const photos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
      const result = calculateLayout(photos, 800, 600, 2, 10);

      expect(result[0]).toEqual({ id: 'a', x: 10, y: 10, width: 385, height: 285 });
      expect(result[1]).toEqual({ id: 'b', x: 405, y: 10, width: 385, height: 285 });
      expect(result[2]).toEqual({ id: 'c', x: 10, y: 305, width: 385, height: 285 });
      expect(result[3]).toEqual({ id: 'd', x: 405, y: 305, width: 385, height: 285 });
    });

    it('centers a lone photo in the last row (5 photos, 2 columns)', () => {
      const photos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }];
      const result = calculateLayout(photos, 800, 640, 2, 10);
      const last = result[4];

      expect(last).toEqual({ id: 'e', x: 207.5, y: 430, width: 385, height: 200 });
      expect(last.x).toBe(800 - (last.x + last.width));
      expect(640 - (last.y + last.height)).toBe(10);
    });
  });

  describe('when the gap is too large', () => {
    const fourPhotos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

    it('throws when photo width would be negative', () => {
      expect(() => calculateLayout(fourPhotos, 300, 600, 2, 101)).toThrow(
        'Gap of 101px is too large: photos would be -1.5px wide and 148.5px tall.',
      );
    });

    it('throws at the exact boundary where photo width becomes zero', () => {
      expect(() => calculateLayout(fourPhotos, 300, 600, 2, 100)).toThrow(
        'Gap of 100px is too large: photos would be 0px wide and 150px tall.',
      );
    });

    it('throws at the exact boundary where photo height becomes zero', () => {
      expect(() => calculateLayout(fourPhotos, 600, 300, 2, 100)).toThrow(
        'Gap of 100px is too large: photos would be 150px wide and 0px tall.',
      );
    });

    it('still lays out photos just below the boundary', () => {
      const result = calculateLayout(fourPhotos, 300, 600, 2, 99);

      expect(result[0]).toEqual({ id: 'a', x: 99, y: 99, width: 1.5, height: 151.5 });
    });

    it('returns an empty layout for no photos, whatever the gap', () => {
      expect(calculateLayout([], 300, 600, 2, 1000)).toEqual([]);
    });
  });
});
