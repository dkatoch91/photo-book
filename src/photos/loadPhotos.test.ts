import { describe, it, expect, vi } from 'vitest';
import { loadPhotos } from './loadPhotos';
import type { ImageLoader } from './loadPhotos';

type FakeImage = { src: string };

const sizes: Record<string, { naturalWidth: number; naturalHeight: number }> = {
  'a.jpg': { naturalWidth: 1200, naturalHeight: 800 },
  'b.jpg': { naturalWidth: 1200, naturalHeight: 1800 },
  'c.jpg': { naturalWidth: 1200, naturalHeight: 1500 },
};

const fakeLoader: ImageLoader<FakeImage> = async (url) => {
  const size = sizes[url];
  if (!size) {
    throw new Error(`404 ${url}`);
  }
  return { image: { src: url }, ...size };
};

const photos = [
  { id: '1', url: 'a.jpg' },
  { id: '2', url: 'missing.jpg' },
  { id: '3', url: 'b.jpg' },
  { id: '4', url: 'c.jpg' },
];

describe('loadPhotos', () => {
  it('returns each loaded photo with its natural size, in the original order', async () => {
    const { loaded } = await loadPhotos(photos, fakeLoader);

    expect(loaded).toEqual([
      { id: '1', url: 'a.jpg', image: { src: 'a.jpg' }, naturalWidth: 1200, naturalHeight: 800 },
      { id: '3', url: 'b.jpg', image: { src: 'b.jpg' }, naturalWidth: 1200, naturalHeight: 1800 },
      { id: '4', url: 'c.jpg', image: { src: 'c.jpg' }, naturalWidth: 1200, naturalHeight: 1500 },
    ]);
  });

  it('skips photos that fail to load and reports their ids', async () => {
    const { failedIds } = await loadPhotos(photos, fakeLoader);

    expect(failedIds).toEqual(['2']);
  });

  it('treats an image with no size as failed', async () => {
    const zeroSize: ImageLoader<FakeImage> = async (url) => ({
      image: { src: url },
      naturalWidth: 0,
      naturalHeight: 0,
    });

    expect(await loadPhotos([{ id: '1', url: 'a.jpg' }], zeroSize)).toEqual({ loaded: [], failedIds: ['1'] });
  });

  it('loads all photos at the same time', async () => {
    const started: string[] = [];
    const loader = vi.fn<ImageLoader<FakeImage>>(async (url) => {
      started.push(url);
      await Promise.resolve();
      return fakeLoader(url);
    });

    const loading = loadPhotos(photos, loader);
    expect(started).toHaveLength(4);
    await loading;
  });

  it('returns nothing for an empty list', async () => {
    expect(await loadPhotos([], fakeLoader)).toEqual({ loaded: [], failedIds: [] });
  });
});
