import { describe, it, expect, vi } from 'vitest';
import { fetchPhotos } from './fetchPhotos';

const serverPhoto = {
  id: 'pixabay-1',
  imageUrl: 'https://pixabay.com/get/g1_1280.jpg',
  width: 1280,
  height: 853,
  alt: 'family, parents',
  creditName: 'Sam',
  creditUrl: 'https://pixabay.com/photos/family-1/',
  source: 'pixabay',
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('fetchPhotos', () => {
  it('requests the given number of photos', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, { photos: [] }));

    await fetchPhotos(12, { fetchFn });

    expect(fetchFn).toHaveBeenCalledWith('/api/photos?count=12', expect.anything());
  });

  it('returns grid photos, with the image URL as url', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, { photos: [serverPhoto] }));

    expect(await fetchPhotos(1, { fetchFn })).toEqual({
      ok: true,
      photos: [
        {
          id: 'pixabay-1',
          url: 'https://pixabay.com/get/g1_1280.jpg',
          width: 1280,
          height: 853,
          alt: 'family, parents',
          creditName: 'Sam',
          creditUrl: 'https://pixabay.com/photos/family-1/',
          source: 'pixabay',
        },
      ],
    });
  });

  it('drops photos with missing fields or an unknown source', async () => {
    const broken = [{ ...serverPhoto, id: 'x', imageUrl: 42 }, { ...serverPhoto, id: 'y', source: 'flickr' }];
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(200, { photos: [...broken, serverPhoto] }));

    const result = await fetchPhotos(3, { fetchFn });

    expect(result.ok && result.photos.map((photo) => photo.id)).toEqual(['pixabay-1']);
  });

  it('returns the server error message', async () => {
    const message = 'The photo service is busy. Please try again in 42 seconds.';
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(429, { error: message }));

    expect(await fetchPhotos(5, { fetchFn })).toEqual({ ok: false, error: message });
  });

  it('treats a malformed success response as an error', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, { photos: 'nope' }));

    expect(await fetchPhotos(5, { fetchFn })).toEqual({ ok: false, error: 'Could not load photos.' });
  });

  it('reports when the photo server cannot be reached', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await fetchPhotos(5, { fetchFn })).toEqual({
      ok: false,
      error: 'Could not reach the photo server.',
    });
  });
});
