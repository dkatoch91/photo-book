import { describe, it, expect, vi } from 'vitest';
import { PhotoProviderError } from './photoProvider.ts';
import type { PhotoProvider, ProviderPhoto } from './photoProvider.ts';
import { createFallbackProvider, createPhotoProvider } from './fallbackProvider.ts';

function photo(id: string, source: ProviderPhoto['source']): ProviderPhoto {
  return {
    id,
    imageUrl: `https://example.test/${id}.jpg`,
    width: 1280,
    height: 853,
    alt: id,
    creditName: 'Someone',
    creditUrl: 'https://example.test/credit',
    source,
  };
}

function fakeProvider(search: PhotoProvider['search']) {
  return { search: vi.fn(search) };
}

const primaryPhotos = [photo('pixabay-1', 'pixabay')];
const fallbackPhotos = [photo('picsum-1', 'picsum')];

describe('createFallbackProvider', () => {
  it('uses the primary provider when it succeeds', async () => {
    const primary = fakeProvider(async () => primaryPhotos);
    const fallback = fakeProvider(async () => fallbackPhotos);

    expect(await createFallbackProvider(primary, fallback).search('family', 1)).toBe(primaryPhotos);
    expect(fallback.search).not.toHaveBeenCalled();
  });

  it.each([
    ['is rate limited', new PhotoProviderError('rate_limited', 30)],
    ['is unavailable', new PhotoProviderError('unavailable')],
    ['throws something unexpected', new Error('boom')],
  ])('falls back when the primary %s', async (_, error) => {
    const primary = fakeProvider(async () => {
      throw error;
    });
    const fallback = fakeProvider(async () => fallbackPhotos);

    expect(await createFallbackProvider(primary, fallback).search('family', 1)).toBe(fallbackPhotos);
    expect(fallback.search).toHaveBeenCalledWith('family', 1);
  });

  it('falls back when the primary finds no photos', async () => {
    const primary = fakeProvider(async () => []);
    const fallback = fakeProvider(async () => fallbackPhotos);

    expect(await createFallbackProvider(primary, fallback).search('family', 1)).toBe(fallbackPhotos);
  });

  it('goes straight to the fallback when there is no primary', async () => {
    const fallback = fakeProvider(async () => fallbackPhotos);

    expect(await createFallbackProvider(null, fallback).search('family', 1)).toBe(fallbackPhotos);
  });

  it('reports rate_limited, with the wait, when the primary was rate limited and the fallback fails', async () => {
    const primary = fakeProvider(async () => {
      throw new PhotoProviderError('rate_limited', 30);
    });
    const fallback = fakeProvider(async () => {
      throw new PhotoProviderError('unavailable');
    });

    await expect(createFallbackProvider(primary, fallback).search('family', 1)).rejects.toMatchObject({
      kind: 'rate_limited',
      retryAfterSeconds: 30,
    });
  });

  it('reports unavailable when both fail for other reasons', async () => {
    const primary = fakeProvider(async () => {
      throw new PhotoProviderError('unavailable');
    });
    const fallback = fakeProvider(async () => {
      throw new Error('boom');
    });

    await expect(createFallbackProvider(primary, fallback).search('family', 1)).rejects.toMatchObject({
      kind: 'unavailable',
    });
  });
});

describe('createPhotoProvider', () => {
  const picsumList = JSON.stringify([
    { id: '0', author: 'A', width: 600, height: 400, url: 'https://unsplash.com/photos/x' },
  ]);

  it.each([
    ['missing', undefined],
    ['empty', ''],
  ])('never calls Pixabay when the key is %s', async (_, pixabayApiKey) => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response(picsumList, { status: 200 }));

    const photos = await createPhotoProvider({ pixabayApiKey, fetchFn }).search('family', 1);

    expect(photos[0].source).toBe('picsum');
    expect(fetchFn.mock.calls.map(([url]) => new URL(String(url)).hostname)).toEqual(['picsum.photos']);
  });

  it('falls back to Picsum when Pixabay fails', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('API rate limit exceeded', { status: 429 }))
      .mockResolvedValueOnce(new Response(picsumList, { status: 200 }));

    const photos = await createPhotoProvider({ pixabayApiKey: 'key', fetchFn }).search('family', 1);

    expect(photos[0].source).toBe('picsum');
    expect(fetchFn.mock.calls.map(([url]) => new URL(String(url)).hostname)).toEqual([
      'pixabay.com',
      'picsum.photos',
    ]);
  });
});
