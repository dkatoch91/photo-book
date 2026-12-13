import type { Tone } from '../src/captions/tones.ts';
import { validateCaptionRequest } from './validateCaptionRequest.ts';

export type CaptionErrorKind = 'busy' | 'image_unreadable' | 'no_caption' | 'unavailable';

export class CaptionError extends Error {
  readonly kind: CaptionErrorKind;

  constructor(kind: CaptionErrorKind) {
    super(`Caption failed: ${kind}`);
    this.name = 'CaptionError';
    this.kind = kind;
  }
}

export type CaptionPhoto = { id: string; imageUrl: string };
export type GenerateCaption = (photo: CaptionPhoto, tone: Tone) => Promise<string>;
export type FindPhoto = (photoId: string) => CaptionPhoto | undefined;

export type CaptionResponse = {
  status: number;
  body: { caption: string } | { error: string };
};

const ERROR_RESPONSES: Record<CaptionErrorKind, CaptionResponse> = {
  busy: { status: 503, body: { error: 'The caption service is busy. Please try again shortly.' } },
  image_unreadable: { status: 422, body: { error: 'Could not read that image.' } },
  no_caption: { status: 502, body: { error: 'Could not write a caption for this image.' } },
  unavailable: { status: 502, body: { error: 'The caption service is unavailable.' } },
};

const UNKNOWN_PHOTO: CaptionResponse = {
  status: 404,
  body: { error: 'Unknown photo. Reload the photos and try again.' },
};

const UNEXPECTED_ERROR: CaptionResponse = { status: 500, body: { error: 'Something went wrong.' } };

function errorResponse(error: unknown): CaptionResponse {
  if (error instanceof CaptionError) {
    return ERROR_RESPONSES[error.kind];
  }
  console.error('Unexpected caption error:', error instanceof Error ? error.name : typeof error);
  return UNEXPECTED_ERROR;
}

export function createCaptionHandler(
  generateCaption: GenerateCaption,
  findPhoto: FindPhoto,
  { maxCacheSize = 500 }: { maxCacheSize?: number } = {},
) {
  const cache = new Map<string, Promise<string>>();

  function remember(key: string, caption: Promise<string>): void {
    cache.delete(key);
    cache.set(key, caption);
    if (cache.size > maxCacheSize) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) {
        cache.delete(oldest);
      }
    }
  }

  function forget(key: string, caption: Promise<string>): void {
    if (cache.get(key) === caption) {
      cache.delete(key);
    }
  }

  function cachedCaption(photo: CaptionPhoto, tone: Tone, refresh: boolean): Promise<string> {
    const key = `${photo.id}:${tone}`;
    const cached = cache.get(key);
    if (cached && !refresh) {
      return cached;
    }

    const caption = generateCaption(photo, tone);
    if (refresh) {
      caption.then(() => remember(key, caption), () => {});
    } else {
      remember(key, caption);
      caption.catch(() => forget(key, caption));
    }
    return caption;
  }

  return async function handleCaptionRequest(body: unknown): Promise<CaptionResponse> {
    const request = validateCaptionRequest(body);
    if (!request.ok) {
      return { status: 400, body: { error: request.error } };
    }

    const photo = findPhoto(request.photoId);
    if (!photo) {
      return UNKNOWN_PHOTO;
    }

    try {
      return { status: 200, body: { caption: await cachedCaption(photo, request.tone, request.refresh) } };
    } catch (error: unknown) {
      return errorResponse(error);
    }
  };
}
