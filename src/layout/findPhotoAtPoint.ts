import type { Placement } from './calculateLayout';

function containsPoint(placement: Placement, x: number, y: number): boolean {
  return (
    x >= placement.x &&
    x <= placement.x + placement.width &&
    y >= placement.y &&
    y <= placement.y + placement.height
  );
}

export function findPhotoAtPoint(placements: Placement[], x: number, y: number): number | null {
  const index = placements.findIndex((placement) => containsPoint(placement, x, y));
  return index === -1 ? null : index;
}
