import { describe, it, expect } from 'vitest';
import {
  CAPTION_LINE_HEIGHT,
  CAPTION_SIDE_PADDING,
  CAPTION_STRIP_HEIGHT,
  MAX_CAPTION_LINES,
  captionPlacement,
} from './captionPlacement';
import { calculateLayout } from './calculateLayout';
import type { Box } from './calculateLayout';

const cell: Box = { x: 20, y: 30, width: 180, height: 240 };

function bottom(box: Box): number {
  return box.y + box.height;
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

function isInside(inner: Box, outer: Box): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && bottom(inner) <= bottom(outer);
}

describe('captionPlacement', () => {
  it('puts the photo at the top of the cell, full width', () => {
    const { photo } = captionPlacement(cell);

    expect(photo).toEqual({ x: 20, y: 30, width: 180, height: 240 - CAPTION_STRIP_HEIGHT });
  });

  it('puts the caption in the strip below the photo', () => {
    const { photo, caption } = captionPlacement(cell);

    expect(caption.y).toBeGreaterThanOrEqual(bottom(photo));
    expect(bottom(caption)).toBeLessThanOrEqual(bottom(cell));
  });

  it('insets the caption from the cell sides', () => {
    const { caption } = captionPlacement(cell);

    expect(caption.x).toBe(cell.x + CAPTION_SIDE_PADDING);
    expect(caption.width).toBe(cell.width - 2 * CAPTION_SIDE_PADDING);
  });

  it(`allows ${MAX_CAPTION_LINES} lines in a normal cell`, () => {
    const { caption, maxLines } = captionPlacement(cell);

    expect(maxLines).toBe(MAX_CAPTION_LINES);
    expect(caption.height).toBeGreaterThanOrEqual(MAX_CAPTION_LINES * CAPTION_LINE_HEIGHT);
  });

  it('keeps the photo and caption inside the cell without overlapping', () => {
    const { photo, caption } = captionPlacement(cell);

    expect(isInside(photo, cell)).toBe(true);
    expect(isInside(caption, cell)).toBe(true);
    expect(overlaps(photo, caption)).toBe(false);
  });

  it('shrinks the strip in a short cell so the photo keeps most of the space', () => {
    const shortCell = { x: 0, y: 0, width: 100, height: 60 };
    const { photo, caption, maxLines } = captionPlacement(shortCell);

    expect(photo.height).toBeGreaterThan(shortCell.height / 2);
    expect(maxLines).toBeLessThan(MAX_CAPTION_LINES);
    expect(caption.height).toBeGreaterThanOrEqual(maxLines * CAPTION_LINE_HEIGHT);
    expect(isInside(caption, shortCell)).toBe(true);
  });

  it('allows no lines when the cell is too small for any text', () => {
    expect(captionPlacement({ x: 0, y: 0, width: 50, height: 20 }).maxLines).toBe(0);
  });

  it('never gives a caption a negative width', () => {
    expect(captionPlacement({ x: 0, y: 0, width: 4, height: 200 }).caption.width).toBe(0);
  });

  it.each([
    [4, 2, 0],
    [9, 3, 10],
    [12, 2, 20],
  ])('keeps every caption off every neighbour for %i photos in %i columns, gap %i', (count, columns, gap) => {
    const photos = Array.from({ length: count }, (_, i) => ({ id: String(i) }));
    const cells = calculateLayout(photos, 400, 520, columns, gap);
    const placed = cells.map(captionPlacement);

    placed.forEach(({ caption, photo }, i) => {
      expect(isInside(caption, cells[i])).toBe(true);
      expect(isInside(photo, cells[i])).toBe(true);
      cells.forEach((other, j) => {
        if (j !== i) {
          expect(overlaps(caption, other)).toBe(false);
        }
      });
    });
  });
});
