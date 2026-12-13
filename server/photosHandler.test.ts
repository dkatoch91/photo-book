import { describe, it, expect, vi } from 'vitest';
import { PhotoProviderError } from './photoProvider.ts';
import type { PhotoProvider, ProviderPhoto } from './photoProvider.ts';
import { createPhotosHandler } from './photosHandler.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

function photo(n: number): ProviderPhoto {
  return {
    id: `pixabay-${n}`,
    imageUrl: `https://pixabay.com/get/g${n}_1280.jpg`,
    width: 1280,
    height: 853,
    alt: 'family',
    creditName: `user${n}`,
    creditUrl: `https://pixabay.com/photos/${n}/`,
    source: 'pixabay',
  };
}

function providerReturningPhotos() {
  return {
    search: vi.fn<PhotoProvider['search']>(async (_query, count) =>
      Array.from({ length: count }, (_, i) => photo(i + 1)),
    ),
  };
}

function clock(start = 0) {
  let time = start;
  return { now: () => time, advance: (ms: number) => (time += ms) };
}

describe('createPhotosHandler', () => {
  it('returns photos for the family query, 20 by default', async () => {
    const provider = providerReturningPhotos();
    const { handlePhotosRequest } = createPhotosHandler(provider);

    const response = await handlePhotosRequest(null);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ photos: Array.from({ length: 20 }, (_, i) => photo(i + 1)) });
    expect(provider.search).toHaveBeenCalledWith('family', 20);
  });

  it('caps count at 200', async () => {
    const provider = providerReturningPhotos();

    await createPhotosHandler(provider).handlePhotosRequest('5000');

    expect(provider.search).toHaveBeenCalledWith('family', 200);
  });

  it.each(['abc', '0', '-3', '1.5', ''])('rejects count=%j', async (count) => {
    const provider = providerReturningPhotos();

    expect(await createPhotosHandler(provider).handlePhotosRequest(count)).toEqual({
      status: 400,
      body: { error: 'count must be a whole number from 1 to 200.' },
    });
    expect(provider.search).not.toHaveBeenCalled();
  });

  it('serves repeat and smaller requests from the cache for 24 hours', async () => {
    const provider = providerReturningPhotos();
    const time = clock();
    const { handlePhotosRequest } = createPhotosHandler(provider, { now: time.now });

    await handlePhotosRequest('10');
    time.advance(DAY_MS - 1);
    const smaller = await handlePhotosRequest('3');

    expect(smaller.body).toEqual({ photos: [photo(1), photo(2), photo(3)] });
    expect(provider.search).toHaveBeenCalledTimes(1);
  });

  it('fetches again after 24 hours', async () => {
    const provider = providerReturningPhotos();
    const time = clock();
    const { handlePhotosRequest } = createPhotosHandler(provider, { now: time.now });

    await handlePhotosRequest('10');
    time.advance(DAY_MS);
    await handlePhotosRequest('10');

    expect(provider.search).toHaveBeenCalledTimes(2);
  });

  it('fetches again when asked for more photos than are cached', async () => {
    const provider = providerReturningPhotos();
    const { handlePhotosRequest } = createPhotosHandler(provider);

    await handlePhotosRequest('5');
    await handlePhotosRequest('8');

    expect(provider.search).toHaveBeenLastCalledWith('family', 8);
  });

  it('shares one provider call between simultaneous requests', async () => {
    const provider = providerReturningPhotos();
    const { handlePhotosRequest } = createPhotosHandler(provider);

    await Promise.all([handlePhotosRequest('5'), handlePhotosRequest('5')]);

    expect(provider.search).toHaveBeenCalledTimes(1);
  });

  it('returns 429 with Retry-After when the provider is rate limited', async () => {
    const provider = {
      search: vi.fn<PhotoProvider['search']>().mockRejectedValue(new PhotoProviderError('rate_limited', 42)),
    };

    expect(await createPhotosHandler(provider).handlePhotosRequest('5')).toEqual({
      status: 429,
      headers: { 'Retry-After': '42' },
      body: { error: 'The photo service is busy. Please try again in 42 seconds.' },
    });
  });

  it('returns 502 when the provider is unavailable', async () => {
    const provider = {
      search: vi.fn<PhotoProvider['search']>().mockRejectedValue(new PhotoProviderError('unavailable')),
    };

    expect(await createPhotosHandler(provider).handlePhotosRequest('5')).toEqual({
      status: 502,
      body: { error: 'Could not load photos right now.' },
    });
  });

  it('returns a generic 500 without leaking an unexpected error', async () => {
    const provider = {
      search: vi.fn<PhotoProvider['search']>().mockRejectedValue(new Error('key=secret-123')),
    };

    const response = await createPhotosHandler(provider).handlePhotosRequest('5');

    expect(response).toEqual({ status: 500, body: { error: 'Something went wrong.' } });
    expect(JSON.stringify(response)).not.toContain('secret');
  });

  it('does not cache failures', async () => {
    const provider = providerReturningPhotos();
    provider.search.mockRejectedValueOnce(new PhotoProviderError('unavailable'));
    const { handlePhotosRequest } = createPhotosHandler(provider);

    expect((await handlePhotosRequest('2')).status).toBe(502);
    expect((await handlePhotosRequest('2')).status).toBe(200);
  });

  describe('findPhoto', () => {
    it('finds a photo it has served, by id', async () => {
      const { handlePhotosRequest, findPhoto } = createPhotosHandler(providerReturningPhotos());

      await handlePhotosRequest('3');

      expect(findPhoto('pixabay-2')).toEqual(photo(2));
      expect(findPhoto('pixabay-99')).toBeUndefined();
    });

    it('forgets photos after 24 hours', async () => {
      const time = clock();
      const { handlePhotosRequest, findPhoto } = createPhotosHandler(providerReturningPhotos(), {
        now: time.now,
      });

      await handlePhotosRequest('3');
      time.advance(DAY_MS);

      expect(findPhoto('pixabay-2')).toBeUndefined();
    });
  });
});
