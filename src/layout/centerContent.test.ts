import { describe, it, expect } from 'vitest';
import { centerContent } from './centerContent';

const PAGE_WIDTH = 400;
const PAGE_HEIGHT = 520;

describe('centerContent', () => {
  it('returns an empty page unchanged', () => {
    expect(centerContent([], PAGE_WIDTH, PAGE_HEIGHT)).toEqual([]);
  });

  it('moves a block sitting at the top down to the vertical centre', () => {
    const [placed] = centerContent([{ id: 'a', x: 20, y: 20, width: 360, height: 200 }], PAGE_WIDTH, PAGE_HEIGHT);

    expect(placed.y).toBe(160);
    expect(PAGE_HEIGHT - (placed.y + placed.height)).toBe(placed.y);
  });

  it('gives the block equal left and right margins', () => {
    const [placed] = centerContent([{ id: 'a', x: 10, y: 20, width: 300, height: 480 }], PAGE_WIDTH, PAGE_HEIGHT);

    expect(placed.x).toBe(50);
    expect(PAGE_WIDTH - (placed.x + placed.width)).toBe(placed.x);
  });

  it('moves every photo by the same amount, keeping sizes, order and extra fields', () => {
    const placements = [
      { id: 'a', x: 20, y: 20, width: 170, height: 100, extra: 1 },
      { id: 'b', x: 210, y: 20, width: 170, height: 140, extra: 2 },
    ];

    const centered = centerContent(placements, PAGE_WIDTH, PAGE_HEIGHT);

    expect(centered.map(({ id, width, height, extra }) => ({ id, width, height, extra }))).toEqual(
      placements.map(({ id, width, height, extra }) => ({ id, width, height, extra })),
    );
    expect(centered[1].x - centered[0].x).toBe(190);
    expect(centered[0].y).toBe(190);
    expect(centered[1].y).toBe(190);
  });

  it('leaves an already centred block where it is', () => {
    const placements = [{ id: 'a', x: 20, y: 20, width: 360, height: 480 }];

    expect(centerContent(placements, PAGE_WIDTH, PAGE_HEIGHT)).toEqual(placements);
  });

  it('does not mutate its input', () => {
    const placements = [{ id: 'a', x: 0, y: 0, width: 100, height: 100 }];

    centerContent(placements, PAGE_WIDTH, PAGE_HEIGHT);

    expect(placements[0]).toEqual({ id: 'a', x: 0, y: 0, width: 100, height: 100 });
  });
});
