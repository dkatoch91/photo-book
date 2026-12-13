export type Spread<T> = {
  left: T[];
  right: T[];
  leftPageIndex: number;
  rightPageIndex: number | null;
};

const PAGES_PER_SPREAD = 2;

export function countSpreads(pageCount: number, pagesPerSpread = PAGES_PER_SPREAD): number {
  return Math.ceil(pageCount / pagesPerSpread);
}

export function getSpread<T>(
  pages: readonly T[][],
  spreadIndex: number,
  pagesPerSpread = PAGES_PER_SPREAD,
): Spread<T> | null {
  const isInRange =
    Number.isInteger(spreadIndex) && spreadIndex >= 0 && spreadIndex < countSpreads(pages.length, pagesPerSpread);
  if (!isInRange) {
    return null;
  }
  const leftPageIndex = spreadIndex * pagesPerSpread;
  const hasRightPage = pagesPerSpread > 1 && leftPageIndex + 1 < pages.length;
  const rightPageIndex = hasRightPage ? leftPageIndex + 1 : null;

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

export function spreadIndexOfPage(pageIndex: number, pagesPerSpread = PAGES_PER_SPREAD): number {
  return Math.floor(pageIndex / pagesPerSpread);
}

export function spreadIndexOfPhoto(photoIndex: number, perPage: number, pagesPerSpread = PAGES_PER_SPREAD): number {
  return spreadIndexOfPage(Math.floor(photoIndex / perPage), pagesPerSpread);
}
