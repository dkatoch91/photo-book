export type Size = { width: number; height: number };

export function fitBook(available: Size, aspectRatio: number, share: number): Size {
  const maxWidth = available.width * share;
  const maxHeight = available.height * share;
  if (maxWidth <= 0 || maxHeight <= 0) {
    return { width: 0, height: 0 };
  }
  const width = Math.min(maxWidth, maxHeight * aspectRatio);
  return { width, height: width / aspectRatio };
}
