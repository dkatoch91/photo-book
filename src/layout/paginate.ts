export function paginate<T>(photos: readonly T[], perPage: number): T[][] {
  if (!Number.isInteger(perPage) || perPage < 1) {
    throw new RangeError('perPage must be a whole number of at least 1.');
  }
  const pages: T[][] = [];
  for (let start = 0; start < photos.length; start += perPage) {
    pages.push(photos.slice(start, start + perPage));
  }
  return pages;
}
