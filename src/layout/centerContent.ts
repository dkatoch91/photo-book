import type { Box } from './calculateLayout';

export function centerContent<T extends Box>(placements: readonly T[], pageWidth: number, pageHeight: number): T[] {
  if (placements.length === 0) {
    return [];
  }
  const left = Math.min(...placements.map(({ x }) => x));
  const top = Math.min(...placements.map(({ y }) => y));
  const right = Math.max(...placements.map(({ x, width }) => x + width));
  const bottom = Math.max(...placements.map(({ y, height }) => y + height));
  const shiftX = (pageWidth - (right - left)) / 2 - left;
  const shiftY = (pageHeight - (bottom - top)) / 2 - top;

  return placements.map((placement) => ({ ...placement, x: placement.x + shiftX, y: placement.y + shiftY }));
}
