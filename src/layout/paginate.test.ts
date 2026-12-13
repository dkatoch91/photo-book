import { describe, it, expect } from 'vitest';
import { paginate } from './paginate';

const photos = ['1', '2', '3', '4', '5', '6', '7'];

describe('paginate', () => {
  it('returns no pages for an empty list', () => {
    expect(paginate([], 4)).toEqual([]);
  });

  it('splits an exact multiple into full pages', () => {
    expect(paginate(photos.slice(0, 6), 3)).toEqual([
      ['1', '2', '3'],
      ['4', '5', '6'],
    ]);
  });

  it('puts the remainder on a shorter last page', () => {
    expect(paginate(photos, 3)).toEqual([['1', '2', '3'], ['4', '5', '6'], ['7']]);
  });

  it('makes one page when perPage is larger than the list', () => {
    expect(paginate(photos, 20)).toEqual([photos]);
  });

  it('makes one page per photo when perPage is 1', () => {
    expect(paginate(['a', 'b'], 1)).toEqual([['a'], ['b']]);
  });

  it('keeps the photo order and does not change the input', () => {
    const input = [...photos];

    expect(paginate(input, 2).flat()).toEqual(photos);
    expect(input).toEqual(photos);
  });

  it.each([0, -1, 1.5, Number.NaN])('rejects perPage %s', (perPage) => {
    expect(() => paginate(photos, perPage)).toThrow(RangeError);
  });
});
