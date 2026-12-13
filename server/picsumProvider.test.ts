import { describe, it, expect, vi } from 'vitest';
import { PhotoProviderError } from './photoProvider.ts';
import { createPicsumProvider } from './picsumProvider.ts';

function listItem(id: number, width = 5000, height = 3333) {
  return {
    id: String(id),
    author: `Author ${id}`,
    width,
    height,
    url: `https://unsplash.com/photos/abc${id}`,
    download_url: `https://picsum.photos/id/${id}/${width}/${height}`,
  };
}

function listResponse(items: unknown[]): Response {
  return new Response(JSON.stringify(items), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createPicsumProvider', () => {
  it('requests the photo list', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(listResponse([listItem(0)]));

    await createPicsumProvider({ fetchFn }).search('family', 1);

    expect(String(fetchFn.mock.calls[0][0])).toBe('https://picsum.photos/v2/list?page=1&limit=1');
  });

  it('maps a list item to a photo scaled to at most 1280px', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(listResponse([listItem(0)]));

    const [photo] = await createPicsumProvider({ fetchFn }).search('family', 1);

    expect(photo).toEqual({
      id: 'picsum-0',
      imageUrl: 'https://picsum.photos/id/0/1280/853',
      width: 1280,
      height: 853,
      alt: 'Photo by Author 0',
      creditName: 'Author 0',
      creditUrl: 'https://unsplash.com/photos/abc0',
      source: 'picsum',
    });
  });

  it('keeps portrait photos portrait', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(listResponse([listItem(3, 3000, 4500)]));

    const [photo] = await createPicsumProvider({ fetchFn }).search('family', 1);

    expect(photo).toMatchObject({ imageUrl: 'https://picsum.photos/id/3/853/1280', width: 853, height: 1280 });
  });

  it('fetches more pages until it has enough photos', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(listResponse([listItem(0), listItem(1)]))
      .mockResolvedValueOnce(listResponse([listItem(2), listItem(3)]));

    const photos = await createPicsumProvider({ fetchFn, maxPerPage: 2 }).search('family', 3);

    expect(photos.map((photo) => photo.id)).toEqual(['picsum-0', 'picsum-1', 'picsum-2']);
    expect(String(fetchFn.mock.calls[1][0])).toBe('https://picsum.photos/v2/list?page=2&limit=2');
  });

  it('reports a failure as unavailable', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response('down', { status: 503 }));

    await expect(createPicsumProvider({ fetchFn }).search('family', 1)).rejects.toBeInstanceOf(
      PhotoProviderError,
    );
  });
});
