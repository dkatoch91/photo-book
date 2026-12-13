export type Spread<T> = {
  left: T[];
  right: T[];
  leftPageIndex: number;
  rightPageIndex: number | null;
};

const PAGES_PER_SPREAD = 2;

export function countSpreads(pageCount: number): number {
  return Math.ceil(pageCount / PAGES_PER_SPREAD);
}

export function getSpread<T>(pages: readonly T[][], spreadIndex: number): Spread<T> | null {
  const isInRange = Number.isInteger(spreadIndex) && spreadIndex >= 0 && spreadIndex < countSpreads(pages.length);
  if (!isInRange) {
    return null;
  }
  const leftPageIndex = spreadIndex * PAGES_PER_SPREAD;
  const rightPageIndex = leftPageIndex + 1 < pages.length ? leftPageIndex + 1 : null;

  return {
    left: pages[leftPageIndex],
    right: rightPageIndex === null ? [] : pages[rightPageIndex],
    leftPageIndex,
    rightPageIndex,
  };
}

export function spreadLabel(
  { leftPageIndex, rightPageIndex }: Pick<Spread<unknown>, 'leftPageIndex' | 'rightPageIndex'>,
  pageCount: number,
): string {
  return rightPageIndex === null
    ? `Page ${leftPageIndex + 1} of ${pageCount}`
    : `Pages ${leftPageIndex + 1}-${rightPageIndex + 1} of ${pageCount}`;
}

export function spreadIndexOfPhoto(photoIndex: number, perPage: number): number {
  return Math.floor(Math.floor(photoIndex / perPage) / PAGES_PER_SPREAD);
}
