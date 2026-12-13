import { DEFAULT_TONE } from '../captions/tones';
import type { Tone } from '../captions/tones';

export type CaptionResult = { ok: true; caption: string } | { ok: false; error: string };

const GENERIC_ERROR = 'Could not load a caption.';
const UNREACHABLE_ERROR = 'Could not reach the caption server.';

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
    return { ok: false, error: UNREACHABLE_ERROR };
  }

  const body = await readJson(response);
  const caption = response.ok ? stringField(body, 'caption') : null;
  if (caption !== null) {
    return { ok: true, caption };
  }
  return { ok: false, error: stringField(body, 'error') ?? GENERIC_ERROR };
}
