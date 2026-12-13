import { describe, it, expect, vi } from 'vitest';
import { CaptionError } from './captionHandler.ts';
import { createImageDownloader } from './downloadImage.ts';

const pexelsUrl =
  'https://images.pexels.com/photos/7322361/pexels-photo-7322361.jpeg?auto=compress&cs=tinysrgb&w=1200';
const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

function imageResponse(
  bytes: Uint8Array<ArrayBuffer> | ReadableStream<Uint8Array<ArrayBuffer>> = jpegBytes,
  headers: Record<string, string> = {},
): Response {
  return new Response(bytes, { status: 200, headers: { 'Content-Type': 'image/jpeg', ...headers } });
}

function redirectTo(location: string): Response {
  return new Response(null, { status: 302, headers: { Location: location } });
}

function fakeFetch(...responses: Array<Response | Error>) {
  const fetchFn = vi.fn<typeof fetch>();
  for (const response of responses) {
    if (response instanceof Error) {
      fetchFn.mockRejectedValueOnce(response);
    } else {
      fetchFn.mockResolvedValueOnce(response);
    }
  }
  return fetchFn;
}

function streamOf(chunks: number[], onPull: () => void = () => {}): ReadableStream<Uint8Array<ArrayBuffer>> {
  let index = 0;
  return new ReadableStream(
    {
      pull(controller) {
        onPull();
        if (index < chunks.length) {
          controller.enqueue(new Uint8Array(chunks[index++]));
        } else {
          controller.close();
        }
      },
    },
    { highWaterMark: 0 },
  );
}

async function kindOfFailure(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return 'resolved';
  } catch (error) {
    return error instanceof CaptionError ? error.kind : 'not a CaptionError';
  }
}

describe('createImageDownloader', () => {
  it('returns the image as base64 with its media type', async () => {
    const download = createImageDownloader(fakeFetch(imageResponse()));

    expect(await download(pexelsUrl)).toEqual({
      mediaType: 'image/jpeg',
      data: Buffer.from(jpegBytes).toString('base64'),
    });
  });

  describe('host allowlist', () => {
    it.each([
      ['a Pexels photo URL', pexelsUrl],
      ['a Pexels URL without parameters', 'https://images.pexels.com/photos/7322361/pexels-photo-7322361.jpeg'],
      ['an upper-case host', 'https://IMAGES.PEXELS.COM/photos/7322361/pexels-photo-7322361.jpeg'],
    ])('allows %s', async (_, url) => {
      const fetchFn = fakeFetch(imageResponse());

      await createImageDownloader(fetchFn)(url);

      expect(fetchFn).toHaveBeenCalledTimes(1);
      expect(new URL(String(fetchFn.mock.calls[0][0])).hostname).toBe('images.pexels.com');
    });

    it.each([
      ['plain http', 'http://images.pexels.com/photos/1/pexels-photo-1.jpeg'],
      ['the Pexels website', 'https://www.pexels.com/photo/1/'],
      ['the bare pexels.com domain', 'https://pexels.com/photos/1/pexels-photo-1.jpeg'],
      ['a subdomain of the image host', 'https://cdn.images.pexels.com/photos/1/a.jpeg'],
      ['a look-alike prefix', 'https://evilimages.pexels.com/a.jpeg'],
      ['a look-alike suffix', 'https://images.pexels.com.evil.com/a.jpeg'],
      ['the allowed host only in the path', 'https://evil.com/images.pexels.com/a.jpeg'],
      ['Pixabay, no longer allowed', 'https://pixabay.com/get/g1234_1280.jpg'],
      ['Picsum, no longer allowed', 'https://picsum.photos/id/10/1280/853'],
      ['another host', 'https://example.com/a.jpg'],
      ['a custom port', 'https://images.pexels.com:8443/photos/1/a.jpeg'],
      ['embedded credentials', 'https://user:pass@images.pexels.com/photos/1/a.jpeg'],
      ['a data URL', 'data:image/jpeg;base64,AAAA'],
      ['text that is not a URL', 'not a url'],
    ])('rejects %s without fetching it', async (_, url) => {
      const fetchFn = fakeFetch(imageResponse());

      expect(await kindOfFailure(createImageDownloader(fetchFn)(url))).toBe('image_unreadable');
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it('follows a redirect that stays on images.pexels.com', async () => {
      const sameHost = 'https://images.pexels.com/photos/7322361/pexels-photo-7322361.jpeg?w=600';
      const fetchFn = fakeFetch(redirectTo(sameHost), imageResponse());

      await createImageDownloader(fetchFn)(pexelsUrl);

      expect(fetchFn).toHaveBeenLastCalledWith(sameHost, expect.anything());
    });

    it.each([
      ['another host', 'https://evil.example/a.jpg'],
      ['plain http', 'http://images.pexels.com/photos/1/a.jpeg'],
      ['the Pexels website', 'https://www.pexels.com/photo/1/'],
      ['Pixabay', 'https://pixabay.com/get/g1234_1280.jpg'],
    ])('rejects a redirect to %s', async (_, location) => {
      const fetchFn = fakeFetch(redirectTo(location), imageResponse());

      expect(await kindOfFailure(createImageDownloader(fetchFn)(pexelsUrl))).toBe('image_unreadable');
      expect(fetchFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('size limit', () => {
    it('allows images up to 5 MB by default', async () => {
      const fiveMb = new Uint8Array(5 * 1024 * 1024);
      const download = createImageDownloader(fakeFetch(imageResponse(fiveMb)));

      expect((await download(pexelsUrl)).mediaType).toBe('image/jpeg');
    });

    it('rejects images over 5 MB by default', async () => {
      const overFiveMb = new Uint8Array(5 * 1024 * 1024 + 1);
      const download = createImageDownloader(fakeFetch(imageResponse(overFiveMb)));

      expect(await kindOfFailure(download(pexelsUrl))).toBe('image_unreadable');
    });

    it('accepts an image exactly at the limit', async () => {
      const download = createImageDownloader(fakeFetch(imageResponse(new Uint8Array(10))), { maxBytes: 10 });

      expect((await download(pexelsUrl)).data).toBe(Buffer.alloc(10).toString('base64'));
    });

    it('rejects a Content-Length over the limit without reading the body', async () => {
      const onPull = vi.fn();
      const response = imageResponse(streamOf([5, 6], onPull), { 'Content-Length': '11' });
      const download = createImageDownloader(fakeFetch(response), { maxBytes: 10 });

      expect(await kindOfFailure(download(pexelsUrl))).toBe('image_unreadable');
      expect(onPull).not.toHaveBeenCalled();
    });

    it('stops reading a body that grows past the limit with no Content-Length', async () => {
      const onPull = vi.fn();
      const response = imageResponse(streamOf([6, 6, 6, 6], onPull));
      const download = createImageDownloader(fakeFetch(response), { maxBytes: 10 });

      expect(await kindOfFailure(download(pexelsUrl))).toBe('image_unreadable');
      expect(onPull.mock.calls.length).toBeLessThan(4);
    });
  });

  it('ignores parameters on the content type', async () => {
    const response = imageResponse(jpegBytes, { 'Content-Type': 'image/png; q=1' });

    expect((await createImageDownloader(fakeFetch(response))(pexelsUrl)).mediaType).toBe('image/png');
  });

  it.each([
    ['a redirect with no location', [new Response(null, { status: 302 })]],
    ['too many redirects', Array.from({ length: 4 }, () => redirectTo(pexelsUrl))],
    ['a 404', [new Response('missing', { status: 404 })]],
    ['a non-image response', [imageResponse(jpegBytes, { 'Content-Type': 'text/html' })]],
    ['an unsupported image type', [imageResponse(jpegBytes, { 'Content-Type': 'image/svg+xml' })]],
    ['a missing content type', [new Response(jpegBytes, { status: 200 })]],
    ['a network failure', [new Error('ECONNRESET')]],
  ])('rejects %s as image_unreadable', async (_, responses) => {
    const download = createImageDownloader(fakeFetch(...responses));

    expect(await kindOfFailure(download(pexelsUrl))).toBe('image_unreadable');
  });
});
