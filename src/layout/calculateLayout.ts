export type Photo = { id: string };
export type Placement = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

function cellSize(pageSize: number, count: number, gap: number): number {
  return (pageSize - gap * (count + 1)) / count;
}

export function calculateLayout(
  photos: Photo[],
  pageWidth: number,
  pageHeight: number,
  columns: number,
  gap = 0,
): Placement[] {
  const rows = Math.ceil(photos.length / columns);
  const cellWidth = cellSize(pageWidth, columns, gap);
  const cellHeight = cellSize(pageHeight, rows, gap);
  const columnStep = cellWidth + gap;
  const rowStep = cellHeight + gap;

  return photos.map((photo, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);

    const isLastRow = row === rows - 1;
    const photosInRow = isLastRow ? photos.length - row * columns : columns;
    const rowOffset = ((columns - photosInRow) * columnStep) / 2;

    return {
      id: photo.id,
      x: gap + rowOffset + column * columnStep,
      y: gap + row * rowStep,
      width: cellWidth,
      height: cellHeight,
    };
  });
}
