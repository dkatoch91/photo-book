import { describe, it, expect } from 'vitest';
import { LAYOUT_TEMPLATES, TEMPLATE_NAMES, isTemplateName } from './layoutTemplates';
import type { Box } from '../calculateLayout';
import { mixedPhotos } from './testPhotos';

const PAGE_WIDTH = 400;
const PAGE_HEIGHT = 520;
const OPTIONS = { columns: 2, gap: 10 };
const EPSILON = 1e-9;

function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width - EPSILON &&
    b.x < a.x + a.width - EPSILON &&
    a.y < b.y + b.height - EPSILON &&
    b.y < a.y + a.height - EPSILON
  );
}

function isInsidePage(box: Box): boolean {
  return (
    box.x >= -EPSILON &&
    box.y >= -EPSILON &&
    box.x + box.width <= PAGE_WIDTH + EPSILON &&
    box.y + box.height <= PAGE_HEIGHT + EPSILON
  );
}

describe('template registry', () => {
  it('offers grid, hero, mosaic and single', () => {
    expect(TEMPLATE_NAMES).toEqual(['grid', 'hero', 'mosaic', 'single']);
  });

  it.each(['grid', 'hero', 'mosaic', 'single'])('recognises %s as a template name', (name) => {
    expect(isTemplateName(name)).toBe(true);
  });

  it.each(['Grid', 'collage', '', 'toString', 'constructor'])('rejects %j', (name) => {
    expect(isTemplateName(name)).toBe(false);
  });
});

describe.each(TEMPLATE_NAMES)('%s template', (name) => {
  const layout = LAYOUT_TEMPLATES[name];

  it('returns no placements for 0 photos', () => {
    expect(layout([], PAGE_WIDTH, PAGE_HEIGHT, OPTIONS)).toEqual([]);
  });

  it('places a single photo inside the page with a real size', () => {
    const [placement, ...rest] = layout(mixedPhotos(1), PAGE_WIDTH, PAGE_HEIGHT, OPTIONS);

    expect(rest).toEqual([]);
    expect(isInsidePage(placement)).toBe(true);
    expect(placement.width).toBeGreaterThan(0);
    expect(placement.height).toBeGreaterThan(0);
  });

  describe.each([1, 2, 3, 5, 8, 12])('with %i photos', (count) => {
    const photos = mixedPhotos(count);
    const placements = layout(photos, PAGE_WIDTH, PAGE_HEIGHT, OPTIONS);

    it('returns one placement per photo, in order, keeping the photo fields', () => {
      expect(placements).toHaveLength(count);
      placements.forEach((placement, i) => expect(placement).toMatchObject(photos[i]));
    });

    it('keeps every placement inside the page', () => {
      placements.forEach((placement) => expect(isInsidePage(placement)).toBe(true));
    });

    it('never overlaps two placements', () => {
      placements.forEach((a, i) =>
        placements.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)),
      );
    });

    it('gives every placement a real size', () => {
      placements.forEach(({ width, height }) => {
        expect(width).toBeGreaterThan(0);
        expect(height).toBeGreaterThan(0);
      });
    });
  });

  it('works with no gap', () => {
    const placements = layout(mixedPhotos(5), PAGE_WIDTH, PAGE_HEIGHT, { columns: 2, gap: 0 });

    expect(placements).toHaveLength(5);
    placements.forEach((a, i) => placements.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
  });

  it('throws when the gap leaves no room for photos', () => {
    expect(() => layout(mixedPhotos(3), PAGE_WIDTH, PAGE_HEIGHT, { columns: 2, gap: 300 })).toThrow(/too large/);
  });
});
