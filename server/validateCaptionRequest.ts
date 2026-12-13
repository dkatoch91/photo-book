import { isPexelsPhotoId } from '../src/photos/pexels.ts';
import { DEFAULT_TONE, TONES, isTone } from '../src/captions/tones.ts';
import type { Tone } from '../src/captions/tones.ts';

export type CaptionRequestResult =
  | { ok: true; photoId: string; tone: Tone; refresh: boolean }
  | { ok: false; error: string };

function readPhotoId(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('photoId' in body)) {
    return null;
  }
  const { photoId } = body;
  return typeof photoId === 'string' && photoId.trim() !== '' ? photoId.trim() : null;
}

function readTone(body: unknown): Tone | null {
  if (typeof body !== 'object' || body === null || !('tone' in body) || body.tone === undefined) {
    return DEFAULT_TONE;
  }
  return isTone(body.tone) ? body.tone : null;
}

function readRefresh(body: unknown): boolean | null {
  if (typeof body !== 'object' || body === null || !('refresh' in body) || body.refresh === undefined) {
    return false;
  }
  return typeof body.refresh === 'boolean' ? body.refresh : null;
}

export function validateCaptionRequest(body: unknown): CaptionRequestResult {
  const photoId = readPhotoId(body);
  if (photoId === null) {
    return { ok: false, error: 'photoId is required.' };
  }
  if (!isPexelsPhotoId(photoId)) {
    return { ok: false, error: 'photoId must be a Pexels photo ID.' };
  }
  const tone = readTone(body);
  if (tone === null) {
    return { ok: false, error: `tone must be one of: ${TONES.join(', ')}.` };
  }
  const refresh = readRefresh(body);
  if (refresh === null) {
    return { ok: false, error: 'refresh must be true or false.' };
  }
  return { ok: true, photoId, tone, refresh };
}
