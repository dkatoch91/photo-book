import { describe, it, expect } from 'vitest';
import { fitBook } from './fitBook';

const SPREAD_ASPECT = 800 / 520;

describe('fitBook', () => {
  it('is limited by width in a tall space', () => {
    const size = fitBook({ width: 1000, height: 2000 }, SPREAD_ASPECT, 0.9);

    expect(size.width).toBe(900);
    expect(size.height).toBeCloseTo(900 / SPREAD_ASPECT);
  });

  it('is limited by height in a wide space', () => {
    const size = fitBook({ width: 3000, height: 600 }, SPREAD_ASPECT, 0.9);

    expect(size.height).toBe(540);
    expect(size.width).toBeCloseTo(540 * SPREAD_ASPECT);
  });

  it('keeps the aspect ratio', () => {
    const size = fitBook({ width: 731, height: 517 }, 400 / 520, 0.9);

    expect(size.width / size.height).toBeCloseTo(400 / 520);
  });

  it.each([
    [{ width: 0, height: 500 }],
    [{ width: 500, height: 0 }],
    [{ width: -10, height: 500 }],
  ])('returns zero size when there is no room (%j)', (available) => {
    expect(fitBook(available, SPREAD_ASPECT, 0.9)).toEqual({ width: 0, height: 0 });
  });
});
