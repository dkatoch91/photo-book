function isIndexIn(list: readonly unknown[], index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < list.length;
}

export function reorder<T>(photos: readonly T[], fromIndex: number, toIndex: number): T[] {
  const result = [...photos];
  if (!isIndexIn(photos, fromIndex) || !isIndexIn(photos, toIndex)) {
    return result;
  }
  result[fromIndex] = photos[toIndex];
  result[toIndex] = photos[fromIndex];
  return result;
}

export function neighbourIndex(index: number, step: -1 | 1, count: number): number | null {
  const neighbour = index + step;
  const isValid = Number.isInteger(index) && index >= 0 && index < count;
  return isValid && neighbour >= 0 && neighbour < count ? neighbour : null;
}
