import { DEFAULT_TONE } from '../captions/tones';
import type { Tone } from '../captions/tones';

export type CaptionResult = { ok: true; caption: string } | { ok: false; error: string; unavailable: boolean };

export const CAPTIONS_UNAVAILABLE = 'Captions are unavailable right now';
const GENERIC_ERROR = 'Could not load a caption.';
const UNAVAILABLE: CaptionResult = { ok: false, error: CAPTIONS_UNAVAILABLE, unavailable: true };

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function stringField(body: unknown, field: string): string | null {
  if (typeof body !== 'object' || body === null || !(field in body)) {
    return null;
  }
  const value: unknown = (body as Record<string, unknown>)[field];
  return typeof value === 'string' && value !== '' ? value : null;
}

export async function fetchCaption(
  photoId: string,
  {
    signal,
    tone = DEFAULT_TONE,
    refresh = false,
    fetchFn = fetch,
  }: { signal?: AbortSignal; tone?: Tone; refresh?: boolean; fetchFn?: typeof fetch } = {},
): Promise<CaptionResult> {
  let response: Response;
  try {
    response = await fetchFn('/api/caption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(refresh ? { photoId, tone, refresh } : { photoId, tone }),
      signal,
    });
  } catch {
    return UNAVAILABLE;
  }

  const body = await readJson(response);
  if (response.ok) {
    const caption = stringField(body, 'caption');
    return caption === null ? { ok: false, error: GENERIC_ERROR, unavailable: false } : { ok: true, caption };
  }
  // Our server always answers errors with JSON; anything else came from a proxy with the server down.
  const serverError = stringField(body, 'error');
  return serverError === null ? UNAVAILABLE : { ok: false, error: serverError, unavailable: false };
}
