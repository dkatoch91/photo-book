import type Anthropic from '@anthropic-ai/sdk';
import { CaptionError } from './captionHandler.ts';

type ImageMediaType = Anthropic.Base64ImageSource['media_type'];

export type DownloadedImage = { mediaType: ImageMediaType; data: string };
export type DownloadImage = (imageUrl: string) => Promise<DownloadedImage>;

export const ALLOWED_IMAGE_HOSTS: ReadonlySet<string> = new Set(['images.pexels.com']);

const MEDIA_TYPES: readonly ImageMediaType[] = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_REDIRECTS = 3;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 10_000;

function unreadable(reason: string): CaptionError {
  console.error(`Image download failed: ${reason}`);
  return new CaptionError('image_unreadable');
}

function toAllowedUrl(text: string, base?: URL): URL {
  let url: URL;
  try {
    url = new URL(text, base);
  } catch {
    throw unreadable('invalid URL');
  }
  const allowed =
    url.protocol === 'https:' &&
    ALLOWED_IMAGE_HOSTS.has(url.hostname) &&
    url.port === '' &&
    url.username === '' &&
    url.password === '';
  if (!allowed) {
    throw unreadable(`disallowed URL on ${url.hostname || url.protocol}`);
  }
  return url;
}

function toMediaType(contentType: string | null): ImageMediaType {
  const type = contentType?.split(';')[0].trim().toLowerCase();
  const mediaType = MEDIA_TYPES.find((allowed) => allowed === type);
  if (!mediaType) {
    throw unreadable(`unsupported content type ${type ?? 'none'}`);
  }
  return mediaType;
}

function isRedirect(status: number): boolean {
  return status >= 300 && status < 400;
}

async function readLimited(response: Response, maxBytes: number): Promise<Buffer> {
  const declared = Number(response.headers.get('content-length'));
  if (declared > maxBytes) {
    await response.body?.cancel();
    throw unreadable(`declared size ${declared} bytes is over the ${maxBytes} byte limit`);
  }
  if (!response.body) {
    return Buffer.alloc(0);
  }

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw unreadable(`image is over the ${maxBytes} byte limit`);
    }
    chunks.push(next.value);
  }
  return Buffer.concat(chunks);
}

export function createImageDownloader(
  fetchFn: typeof fetch = fetch,
  { maxBytes = DEFAULT_MAX_BYTES }: { maxBytes?: number } = {},
): DownloadImage {
  async function fetchFollowingAllowedRedirects(imageUrl: string): Promise<Response> {
    let url = toAllowedUrl(imageUrl);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const response = await fetchFn(url.href, {
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!isRedirect(response.status)) {
        return response;
      }
      const location = response.headers.get('location');
      if (!location) {
        throw unreadable(`redirect ${response.status} without a location`);
      }
      url = toAllowedUrl(location, url);
    }
    throw unreadable('too many redirects');
  }

  return async (imageUrl) => {
    try {
      const response = await fetchFollowingAllowedRedirects(imageUrl);
      if (!response.ok) {
        throw unreadable(`status ${response.status}`);
      }
      const mediaType = toMediaType(response.headers.get('content-type'));
      const bytes = await readLimited(response, maxBytes);
      return { mediaType, data: bytes.toString('base64') };
    } catch (error: unknown) {
      if (error instanceof CaptionError) {
        throw error;
      }
      throw unreadable(error instanceof Error ? error.name : 'unknown error');
    }
  };
}
