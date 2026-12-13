import { describe, it, expect } from 'vitest';
import { HERO_SHARE, heroLayout } from './heroLayout';
import { mixedPhotos } from './testPhotos';

const options = { columns: 2, gap: 10 };

describe('heroLayout', () => {
  it('fills the page inside the margin with one photo', () => {
    expect(heroLayout(mixedPhotos(1), 400, 520, options)).toMatchObject([{ x: 10, y: 10, width: 380, height: 500 }]);
  });

  it('puts the first photo on top, spanning the width', () => {
    const [hero] = heroLayout(mixedPhotos(4), 400, 520, options);

    expect(hero).toMatchObject({ id: '1', x: 10, y: 10, width: 380 });
    expect(hero.height).toBeCloseTo((500 - 10) * HERO_SHARE);
  });

  it('puts the rest in one row below the hero, sharing the width', () => {
    const [hero, ...rest] = heroLayout(mixedPhotos(4), 400, 520, options);
    const rowTop = hero.y + hero.height + 10;

    rest.forEach((placement) => {
      expect(placement.y).toBeCloseTo(rowTop);
      expect(placement.y + placement.height).toBeCloseTo(510);
      expect(placement.width).toBeCloseTo((380 - 2 * 10) / 3);
    });
    expect(rest[0].x).toBe(10);
    expect(rest[2].x + rest[2].width).toBeCloseTo(390);
  });

  it('makes the hero the largest photo', () => {
    const [hero, ...rest] = heroLayout(mixedPhotos(3), 400, 520, options);

    rest.forEach((placement) => expect(hero.width * hero.height).toBeGreaterThan(placement.width * placement.height));
  });
});
