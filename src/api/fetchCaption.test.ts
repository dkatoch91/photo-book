import { describe, it, expect, vi } from 'vitest';
import { fetchCaption } from './fetchCaption';

const photoId = 'pixabay-123';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('fetchCaption', () => {
  it('posts the photo id and returns the caption', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, { caption: 'Hi.' }));

    expect(await fetchCaption(photoId, { fetchFn })).toEqual({ ok: true, caption: 'Hi.' });
    expect(fetchFn).toHaveBeenCalledWith('/api/caption', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ photoId, tone: 'warm' }),
    }));
  });

  it('asks the server for a fresh caption when refresh is set', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, { caption: 'New.' }));

    await fetchCaption(photoId, { fetchFn, refresh: true });

    expect(fetchFn).toHaveBeenCalledWith('/api/caption', expect.objectContaining({
      body: JSON.stringify({ photoId, tone: 'warm', refresh: true }),
    }));
  });

  it('sends the chosen tone', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, { caption: 'Hi.' }));

    await fetchCaption(photoId, { fetchFn, tone: 'poetic' });

    expect(fetchFn).toHaveBeenCalledWith('/api/caption', expect.objectContaining({
      body: JSON.stringify({ photoId, tone: 'poetic' }),
    }));
  });

  it('returns the server error message', async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(422, { error: 'Could not read that image.' }));

    expect(await fetchCaption(photoId, { fetchFn })).toEqual({
      ok: false,
      error: 'Could not read that image.',
      unavailable: false,
    });
  });

  it("passes on the caption server's own busy message", async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(503, { error: 'The caption service is busy. Try again shortly.' }));

    expect(await fetchCaption(photoId, { fetchFn })).toEqual({
      ok: false,
      error: 'The caption service is busy. Try again shortly.',
      unavailable: false,
    });
  });

  it.each([
    ['a gateway page', new Response('<html>', { status: 504 })],
    ['an empty proxy error', new Response(null, { status: 500 })],
    ['a bad gateway', new Response('Bad Gateway', { status: 502 })],
  ])('treats %s as captions being unavailable', async (_, response) => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(response);

    expect(await fetchCaption(photoId, { fetchFn })).toEqual({
      ok: false,
      error: 'Captions are unavailable right now',
      unavailable: true,
    });
  });

  it('treats a success response without a caption as an error', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(200, {}));

    expect(await fetchCaption(photoId, { fetchFn })).toEqual({
      ok: false,
      error: 'Could not load a caption.',
      unavailable: false,
    });
  });

  it('reports captions as unavailable when the caption server cannot be reached', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await fetchCaption(photoId, { fetchFn })).toEqual({
      ok: false,
      error: 'Captions are unavailable right now',
      unavailable: true,
    });
  });
});
