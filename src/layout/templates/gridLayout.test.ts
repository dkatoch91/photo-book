import { describe, it, expect } from 'vitest';
import { gridLayout } from './gridLayout';
import { calculateLayout } from '../calculateLayout';
import { mixedPhotos } from './testPhotos';

describe('gridLayout', () => {
  it.each([
    [0, 2, 0],
    [4, 2, 10],
    [5, 2, 10],
    [9, 3, 20],
  ])('matches calculateLayout for %i photos, %i columns, gap %i', (count, columns, gap) => {
    const photos = mixedPhotos(count);

    expect(gridLayout(photos, 400, 520, { columns, gap })).toEqual(calculateLayout(photos, 400, 520, columns, gap));
  });
});
