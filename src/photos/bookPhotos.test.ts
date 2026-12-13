import { describe, it, expect } from 'vitest';
import { adjacentLoadedIndex, arrangeByIds, toBookPhotos } from './bookPhotos';
import type { BookPhoto, PhotoLoad } from './bookPhotos';

const sources = [
  { id: '1', url: 'a.jpg' },
  { id: '2', url: 'b.jpg' },
  { id: '3', url: 'c.jpg' },
];

function loaded(image = 'img'): PhotoLoad<string> {
  return { status: 'loaded', image, naturalWidth: 1200, naturalHeight: 800 };
}

describe('toBookPhotos', () => {
  it('marks photos with no load result yet as loading', () => {
    expect(toBookPhotos(sources, {})).toEqual([
      { id: '1', url: 'a.jpg', status: 'loading' },
      { id: '2', url: 'b.jpg', status: 'loading' },
      { id: '3', url: 'c.jpg', status: 'loading' },
    ]);
  });

  it('merges each load result into its photo, keeping the order', () => {
    expect(toBookPhotos(sources, { '3': { status: 'failed' }, '1': loaded() })).toEqual([
      { id: '1', url: 'a.jpg', status: 'loaded', image: 'img', naturalWidth: 1200, naturalHeight: 800 },
      { id: '2', url: 'b.jpg', status: 'loading' },
      { id: '3', url: 'c.jpg', status: 'failed' },
    ]);
  });
});

describe('adjacentLoadedIndex', () => {
  const photos: BookPhoto<string>[] = [
    { id: '1', url: 'a', ...loaded() },
    { id: '2', url: 'b', status: 'failed' },
    { id: '3', url: 'c', status: 'loading' },
    { id: '4', url: 'd', ...loaded() },
  ];

  it('skips photos that are not loaded, going forward', () => {
    expect(adjacentLoadedIndex(photos, 0, 1)).toBe(3);
  });

  it('skips photos that are not loaded, going back', () => {
    expect(adjacentLoadedIndex(photos, 3, -1)).toBe(0);
  });

  it('returns null at the ends', () => {
    expect(adjacentLoadedIndex(photos, 3, 1)).toBeNull();
    expect(adjacentLoadedIndex(photos, 0, -1)).toBeNull();
  });

  it('returns null when the start is not in the list', () => {
    expect(adjacentLoadedIndex(photos, -1, 1)).toBeNull();
  });
});

describe('arrangeByIds', () => {
  const photos = [
    { id: '1', url: 'a', status: 'loading' as const },
    { id: '2', url: 'b', status: 'failed' as const },
    { id: '3', url: 'c', status: 'loading' as const },
  ];

  it('puts the photos in the given order', () => {
    expect(arrangeByIds(photos, ['3', '1', '2']).map(({ id }) => id)).toEqual(['3', '1', '2']);
  });

  it('keeps the latest version of each photo', () => {
    const updated = [photos[0], { id: '2', url: 'b', status: 'loading' as const }, photos[2]];

    expect(arrangeByIds(updated, ['2', '1', '3'])[0]).toBe(updated[1]);
  });

  it('drops unknown ids and adds photos missing from the order at the end', () => {
    expect(arrangeByIds(photos, ['9', '2']).map(({ id }) => id)).toEqual(['2', '1', '3']);
  });
});
