export type Photo = { id: string };
export type Placement = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export function calculateLayout(
  photos: Photo[],
  pageWidth: number,
  pageHeight: number,
  columns: number,
): Placement[] {
  const rows = Math.ceil(photos.length / columns);
  const cellWidth = pageWidth / columns;
  const cellHeight = pageHeight / rows;

  return photos.map((photo, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);

    const isLastRow = row === rows - 1;
    const photosInRow = isLastRow ? photos.length - row * columns : columns;
    const rowOffset = ((columns - photosInRow) * cellWidth) / 2;

    return {
      id: photo.id,
      x: rowOffset + column * cellWidth,
      y: row * cellHeight,
      width: cellWidth,
      height: cellHeight,
    };
  });
}
