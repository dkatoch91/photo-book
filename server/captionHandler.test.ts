import { describe, it, expect, vi } from 'vitest';
import { CaptionError, createCaptionHandler } from './captionHandler.ts';
import type { GenerateCaption } from './captionHandler.ts';
import type { CaptionPhoto } from './captionHandler.ts';

function photo(id: string, imageUrl = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`): CaptionPhoto {
  return { id, imageUrl };
}

const photos = new Map([
  ['101', photo('101')],
  ['102', photo('102')],
  ['103', photo('103')],
  ['201', photo('201', 'https://images.pexels.com/photos/200/pexels-photo-200.jpeg')],
  ['202', photo('202', 'https://images.pexels.com/photos/200/pexels-photo-200.jpeg')],
]);
const findPhoto = (id: string) => photos.get(id);
const photoId = '101';

function captioner(result: GenerateCaption) {
  return vi.fn<GenerateCaption>(result);
}

describe('createCaptionHandler', () => {
  it('captions the photo with that id', async () => {
    const generate = captioner(async () => 'A sunny day at the beach.');
    const handle = createCaptionHandler(generate, findPhoto);

    expect(await handle({ photoId })).toEqual({
      status: 200,
      body: { caption: 'A sunny day at the beach.' },
    });
    expect(generate).toHaveBeenCalledWith(photo('101'), 'warm');
  });

  it('returns 400 and does not call the API for invalid input', async () => {
    const generate = captioner(async () => 'unused');

    expect(await createCaptionHandler(generate, findPhoto)({})).toEqual({
      status: 400,
      body: { error: 'photoId is required.' },
    });
    expect(generate).not.toHaveBeenCalled();
  });

  it('returns 404 for a photo id it does not know', async () => {
    const generate = captioner(async () => 'unused');

    expect(await createCaptionHandler(generate, findPhoto)({ photoId: '999' })).toEqual({
      status: 404,
      body: { error: 'Unknown photo. Reload the photos and try again.' },
    });
    expect(generate).not.toHaveBeenCalled();
  });

  it.each([
    ['busy', 503, 'The caption service is busy. Please try again shortly.'],
    ['image_unreadable', 422, 'Could not read that image.'],
    ['no_caption', 502, 'Could not write a caption for this image.'],
    ['unavailable', 502, 'The caption service is unavailable.'],
  ] as const)('maps a %s error to %i', async (kind, status, error) => {
    const handle = createCaptionHandler(
      captioner(async () => {
        throw new CaptionError(kind);
      }),
      findPhoto,
    );

    expect(await handle({ photoId })).toEqual({ status, body: { error } });
  });

  it('returns a generic 500 without leaking the raw error', async () => {
    const handle = createCaptionHandler(
      captioner(async () => {
        throw new Error('401 invalid x-api-key sk-ant-secret-123');
      }),
      findPhoto,
    );

    const response = await handle({ photoId });

    expect(response).toEqual({ status: 500, body: { error: 'Something went wrong.' } });
    expect(JSON.stringify(response)).not.toContain('sk-ant');
  });

  it('passes the requested tone to the captioner, warm by default', async () => {
    const generate = captioner(async () => 'Caption.');
    const handle = createCaptionHandler(generate, findPhoto);

    await handle({ photoId });
    await handle({ photoId, tone: 'poetic' });

    expect(generate.mock.calls.map(([, tone]) => tone)).toEqual(['warm', 'poetic']);
  });

  it('caches each tone of a photo separately', async () => {
    const generate = captioner(async (_photo, tone) => `A ${tone} caption.`);
    const handle = createCaptionHandler(generate, findPhoto);

    const warm = await handle({ photoId, tone: 'warm' });
    const playful = await handle({ photoId, tone: 'playful' });
    const warmAgain = await handle({ photoId });

    expect(warm.body).toEqual({ caption: 'A warm caption.' });
    expect(playful.body).toEqual({ caption: 'A playful caption.' });
    expect(warmAgain.body).toEqual({ caption: 'A warm caption.' });
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('refreshing one tone leaves the other tones cached', async () => {
    const generate = vi
      .fn<GenerateCaption>()
      .mockResolvedValueOnce('Warm one.')
      .mockResolvedValueOnce('Poetic one.')
      .mockResolvedValueOnce('Warm two.');
    const handle = createCaptionHandler(generate, findPhoto);

    await handle({ photoId, tone: 'warm' });
    await handle({ photoId, tone: 'poetic' });
    await handle({ photoId, tone: 'warm', refresh: true });

    expect((await handle({ photoId, tone: 'poetic' })).body).toEqual({ caption: 'Poetic one.' });
    expect((await handle({ photoId, tone: 'warm' })).body).toEqual({ caption: 'Warm two.' });
    expect(generate).toHaveBeenCalledTimes(3);
  });

  it('caches captions by photo id', async () => {
    const generate = captioner(async () => 'Cached caption.');
    const handle = createCaptionHandler(generate, findPhoto);

    await handle({ photoId });
    const second = await handle({ photoId });

    expect(second.body).toEqual({ caption: 'Cached caption.' });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('keys the cache by photo id, not image URL', async () => {
    const generate = captioner(async (p) => `Caption for ${p.id}.`);
    const handle = createCaptionHandler(generate, findPhoto);

    const a = await handle({ photoId: '201' });
    const b = await handle({ photoId: '202' });

    expect(a.body).toEqual({ caption: 'Caption for 201.' });
    expect(b.body).toEqual({ caption: 'Caption for 202.' });
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('shares one API call between simultaneous requests for the same photo', async () => {
    const generate = captioner(async () => 'Shared caption.');
    const handle = createCaptionHandler(generate, findPhoto);

    await Promise.all([handle({ photoId }), handle({ photoId })]);

    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('does not cache failures, so a later request can succeed', async () => {
    const generate = vi
      .fn<GenerateCaption>()
      .mockRejectedValueOnce(new CaptionError('busy'))
      .mockResolvedValueOnce('Second try.');
    const handle = createCaptionHandler(generate, findPhoto);

    expect((await handle({ photoId })).status).toBe(503);
    expect(await handle({ photoId })).toEqual({ status: 200, body: { caption: 'Second try.' } });
  });

  it('makes a fresh API call on refresh and caches the new caption', async () => {
    const generate = vi
      .fn<GenerateCaption>()
      .mockResolvedValueOnce('First caption.')
      .mockResolvedValueOnce('Second caption.');
    const handle = createCaptionHandler(generate, findPhoto);

    await handle({ photoId });
    const refreshed = await handle({ photoId, refresh: true });
    const afterwards = await handle({ photoId });

    expect(refreshed.body).toEqual({ caption: 'Second caption.' });
    expect(afterwards.body).toEqual({ caption: 'Second caption.' });
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('keeps the cached caption when a refresh fails', async () => {
    const generate = vi
      .fn<GenerateCaption>()
      .mockResolvedValueOnce('Good caption.')
      .mockRejectedValueOnce(new CaptionError('busy'));
    const handle = createCaptionHandler(generate, findPhoto);

    await handle({ photoId });
    expect((await handle({ photoId, refresh: true })).status).toBe(503);
    expect(await handle({ photoId })).toEqual({ status: 200, body: { caption: 'Good caption.' } });
  });

  it('evicts the oldest caption once the cache is full', async () => {
    const generate = captioner(async () => 'Caption.');
    const handle = createCaptionHandler(generate, findPhoto, { maxCacheSize: 2 });

    for (const id of ['101', '102', '103']) {
      await handle({ photoId: id });
    }
    await handle({ photoId: '103' });
    await handle({ photoId: '101' });

    expect(generate).toHaveBeenCalledTimes(4);
  });
});
