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
});
