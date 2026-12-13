export type Photo = { id: string; url?: string };
export type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
};
export type Placement<T extends Photo = Photo> = T & Box;

function cellSize(pageSize: number, count: number, gap: number): number {
  return (pageSize - gap * (count + 1)) / count;
}

function assertGapFits(gap: number, cellWidth: number, cellHeight: number): void {
  if (cellWidth <= 0 || cellHeight <= 0) {
    throw new Error(
      `Gap of ${gap}px is too large: photos would be ${cellWidth}px wide and ${cellHeight}px tall. ` +
        'Use a smaller gap, fewer columns, or a larger page.',
    );
  }
}

export function calculateLayout<T extends Photo>(
  photos: T[],
  pageWidth: number,
  pageHeight: number,
  columns: number,
  gap = 0,
): Placement<T>[] {
  if (photos.length === 0) {
    return [];
  }

  const rows = Math.ceil(photos.length / columns);
  const cellWidth = cellSize(pageWidth, columns, gap);
  const cellHeight = cellSize(pageHeight, rows, gap);
  assertGapFits(gap, cellWidth, cellHeight);

  const columnStep = cellWidth + gap;
  const rowStep = cellHeight + gap;

  return photos.map((photo, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);

    const isLastRow = row === rows - 1;
    const photosInRow = isLastRow ? photos.length - row * columns : columns;
    const rowOffset = ((columns - photosInRow) * columnStep) / 2;

    return {
      ...photo,
      x: gap + rowOffset + column * columnStep,
      y: gap + row * rowStep,
      width: cellWidth,
      height: cellHeight,
    };
  });
}
