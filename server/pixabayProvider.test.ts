import { describe, it, expect, vi } from 'vitest';
import { PhotoProviderError } from './photoProvider.ts';
import { createPixabayProvider } from './pixabayProvider.ts';

const apiKey = 'test-pixabay-key-123';

function hit(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    pageURL: `https://pixabay.com/photos/family-${id}/`,
    tags: 'family, parents, child',
    webformatURL: `https://pixabay.com/get/g${id}_640.jpg`,
    webformatWidth: 640,
    webformatHeight: 427,
    largeImageURL: `https://pixabay.com/get/g${id}_1280.jpg`,
    imageWidth: 6000,
    imageHeight: 4000,
    user: `user${id}`,
    ...overrides,
  };
}

function hits(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, i) => hit(from + i));
}

function pixabayResponse(results: unknown[], totalHits = 500): Response {
  return new Response(JSON.stringify({ total: 1000, totalHits, hits: results }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function requestedUrl(fetchFn: ReturnType<typeof vi.fn<typeof fetch>>, call = 0): URL {
  return new URL(String(fetchFn.mock.calls[call][0]));
}

async function failureOf(promise: Promise<unknown>): Promise<PhotoProviderError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof PhotoProviderError) {
      return error;
    }
    throw new Error(`Expected a PhotoProviderError, got ${String(error)}`, { cause: error });
  }
  throw new Error('Expected the search to fail');
}

describe('createPixabayProvider', () => {
  it('searches for photos with safe search on', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(pixabayResponse(hits(1, 5)));

    await createPixabayProvider({ apiKey, fetchFn }).search('family', 5);

    const url = requestedUrl(fetchFn);
    expect(url.origin + url.pathname).toBe('https://pixabay.com/api/');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      key: apiKey,
      q: 'family',
      image_type: 'photo',
      safesearch: 'true',
      per_page: '5',
      page: '1',
    });
  });

  it('maps a hit to a photo using largeImageURL and the user credit', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(pixabayResponse([hit(7)]));

    const [photo] = await createPixabayProvider({ apiKey, fetchFn }).search('family', 1);

    expect(photo).toEqual({
      id: 'pixabay-7',
      imageUrl: 'https://pixabay.com/get/g7_1280.jpg',
      width: 1280,
      height: 853,
      alt: 'family, parents, child',
      creditName: 'user7',
      creditUrl: 'https://pixabay.com/photos/family-7/',
      source: 'pixabay',
    });
  });

  it('keeps the size of an original smaller than 1280px', async () => {
    const small = hit(1, { imageWidth: 900, imageHeight: 1200 });
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(pixabayResponse([small]));

    const [photo] = await createPixabayProvider({ apiKey, fetchFn }).search('family', 1);

    expect([photo.width, photo.height]).toEqual([900, 1200]);
  });

  it('uses webformatURL and its size when largeImageURL is missing', async () => {
    const noLarge = hit(2, { largeImageURL: undefined });
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(pixabayResponse([noLarge]));

    const [photo] = await createPixabayProvider({ apiKey, fetchFn }).search('family', 1);

    expect(photo).toMatchObject({
      imageUrl: 'https://pixabay.com/get/g2_640.jpg',
      width: 640,
      height: 427,
    });
  });

  it('skips hits that have no usable image', async () => {
    const broken = hit(3, { largeImageURL: undefined, webformatURL: undefined });
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(pixabayResponse([broken, hit(4)]));

    const photos = await createPixabayProvider({ apiKey, fetchFn }).search('family', 2);

    expect(photos.map((photo) => photo.id)).toEqual(['pixabay-4']);
  });

  it('fetches more pages until it has enough photos', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(pixabayResponse(hits(1, 3)))
      .mockResolvedValueOnce(pixabayResponse(hits(4, 6)));

    const photos = await createPixabayProvider({ apiKey, fetchFn, maxPerPage: 3 }).search('family', 5);

    expect(photos).toHaveLength(5);
    expect(requestedUrl(fetchFn, 1).searchParams.get('page')).toBe('2');
    expect(requestedUrl(fetchFn, 1).searchParams.get('per_page')).toBe('3');
  });

  it('stops paging when Pixabay has no more results', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(pixabayResponse(hits(1, 3), 4))
      .mockResolvedValueOnce(pixabayResponse(hits(4, 4), 4));

    const photos = await createPixabayProvider({ apiKey, fetchFn, maxPerPage: 3 }).search('family', 10);

    expect(photos).toHaveLength(4);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('asks for at least 3 per page, the Pixabay minimum', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(pixabayResponse(hits(1, 3)));

    const photos = await createPixabayProvider({ apiKey, fetchFn }).search('family', 1);

    expect(requestedUrl(fetchFn).searchParams.get('per_page')).toBe('3');
    expect(photos).toHaveLength(1);
  });

  it('reports a 429 as rate_limited with the reset time', async () => {
    const limited = new Response('API rate limit exceeded', {
      status: 429,
      headers: { 'X-RateLimit-Reset': '42' },
    });
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(limited);

    const error = await failureOf(createPixabayProvider({ apiKey, fetchFn }).search('family', 5));

    expect(error.kind).toBe('rate_limited');
    expect(error.retryAfterSeconds).toBe(42);
  });

  it.each([
    ['a bad key', () => new Response('[ERROR 400] Invalid key', { status: 400 })],
    ['a server error', () => new Response('oops', { status: 500 })],
    ['malformed JSON', () => new Response('<html>', { status: 200 })],
    ['an unexpected shape', () => new Response(JSON.stringify({ hits: 'nope' }), { status: 200 })],
  ])('reports %s as unavailable without leaking the key', async (_, makeResponse) => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(makeResponse());

    const error = await failureOf(createPixabayProvider({ apiKey, fetchFn }).search('family', 5));

    expect(error.kind).toBe('unavailable');
    expect(error.message).not.toContain(apiKey);
  });

  it('reports a network failure as unavailable', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));

    const error = await failureOf(createPixabayProvider({ apiKey, fetchFn }).search('family', 5));

    expect(error.kind).toBe('unavailable');
  });
});
