import { describe, it, expect } from 'vitest';
import { countSpreads, getSpread, spreadIndexOfPage, spreadIndexOfPhoto, spreadLabel } from './getSpread';

const fourPages = [['a'], ['b'], ['c'], ['d']];
const threePages = [['a'], ['b'], ['c']];

describe('countSpreads', () => {
  it.each([
    [0, 0],
    [1, 1],
    [2, 1],
    [3, 2],
    [4, 2],
  ])('%i pages make %i spreads', (pageCount, expected) => {
    expect(countSpreads(pageCount)).toBe(expected);
  });
});

describe('getSpread', () => {
  it('returns the first two pages for spread 0', () => {
    expect(getSpread(fourPages, 0)).toEqual({ left: ['a'], right: ['b'], leftPageIndex: 0, rightPageIndex: 1 });
  });

  it('returns the next two pages for spread 1', () => {
    expect(getSpread(fourPages, 1)).toEqual({ left: ['c'], right: ['d'], leftPageIndex: 2, rightPageIndex: 3 });
  });

  it('leaves the right page empty on a last spread with one page', () => {
    expect(getSpread(threePages, 1)).toEqual({ left: ['c'], right: [], leftPageIndex: 2, rightPageIndex: null });
  });

  it('returns a single page as a left page with an empty right page', () => {
    expect(getSpread([['a', 'b']], 0)).toEqual({ left: ['a', 'b'], right: [], leftPageIndex: 0, rightPageIndex: null });
  });

  it.each([
    ['a negative index', -1],
    ['an index past the last spread', 2],
    ['a fractional index', 0.5],
    ['NaN', Number.NaN],
  ])('returns null for %s', (_, spreadIndex) => {
    expect(getSpread(fourPages, spreadIndex)).toBeNull();
  });

  it('returns null when there are no pages', () => {
    expect(getSpread([], 0)).toBeNull();
  });
});

describe('spreadLabel', () => {
  it('names both pages of a full spread', () => {
    expect(spreadLabel({ leftPageIndex: 2, rightPageIndex: 3 }, 12)).toBe('Pages 3-4 of 12');
  });

  it('names a single page on a last spread', () => {
    expect(spreadLabel({ leftPageIndex: 2, rightPageIndex: null }, 3)).toBe('Page 3 of 3');
  });
});

describe('spreadIndexOfPhoto', () => {
  it.each([
    [0, 4, 0],
    [3, 4, 0],
    [4, 4, 0],
    [7, 4, 0],
    [8, 4, 1],
    [15, 4, 1],
    [16, 4, 2],
    [0, 1, 0],
    [2, 1, 1],
  ])('photo %i with %i per page is on spread %i', (photoIndex, perPage, expected) => {
    expect(spreadIndexOfPhoto(photoIndex, perPage)).toBe(expected);
  });
});

describe('one page per spread', () => {
  it('counts one spread per page', () => {
    expect(countSpreads(3, 1)).toBe(3);
    expect(countSpreads(0, 1)).toBe(0);
  });

  it('shows each page on its own, with an empty right side', () => {
    expect(getSpread(threePages, 1, 1)).toEqual({ left: ['b'], right: [], leftPageIndex: 1, rightPageIndex: null });
  });

  it('returns null past the last page', () => {
    expect(getSpread(threePages, 3, 1)).toBeNull();
  });

  it('finds the page a photo is on', () => {
    expect(spreadIndexOfPhoto(9, 4, 1)).toBe(2);
  });
});

describe('spreadIndexOfPage', () => {
  it.each([
    [0, 2, 0],
    [1, 2, 0],
    [2, 2, 1],
    [5, 2, 2],
    [5, 1, 5],
  ])('page %i with %i pages per spread is on spread %i', (pageIndex, pagesPerSpread, expected) => {
    expect(spreadIndexOfPage(pageIndex, pagesPerSpread)).toBe(expected);
  });
});
