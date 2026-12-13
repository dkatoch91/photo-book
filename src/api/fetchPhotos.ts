import { isPhotoSource } from './photoCredits';
import type { PhotoSource } from './photoCredits';

export type GridPhoto = {
  id: string;
  url: string;
  width: number;
  height: number;
  alt: string;
  creditName: string;
  creditUrl: string;
  source: PhotoSource;
};

export type PhotosResult = { ok: true; photos: GridPhoto[] } | { ok: false; error: string };

const GENERIC_ERROR = 'Could not load photos.';
const UNREACHABLE_ERROR = 'Could not reach the photo server.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toGridPhoto(value: unknown): GridPhoto | null {
  if (!isRecord(value)) {
    return null;
  }
  const { id, imageUrl, width, height, alt, creditName, creditUrl, source } = value;
  if (
    typeof id !== 'string' ||
    typeof imageUrl !== 'string' ||
    typeof width !== 'number' ||
    typeof height !== 'number' ||
    typeof alt !== 'string' ||
    typeof creditName !== 'string' ||
    typeof creditUrl !== 'string' ||
    !isPhotoSource(source)
  ) {
    return null;
  }
  return { id, url: imageUrl, width, height, alt, creditName, creditUrl, source };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function fetchPhotos(
  count: number,
  { signal, fetchFn = fetch }: { signal?: AbortSignal; fetchFn?: typeof fetch } = {},
): Promise<PhotosResult> {
  let response: Response;
  try {
    response = await fetchFn(`/api/photos?count=${count}`, { signal });
  } catch {
    return { ok: false, error: UNREACHABLE_ERROR };
  }

  const body = await readJson(response);
  if (!response.ok) {
    const error = isRecord(body) && typeof body.error === 'string' ? body.error : GENERIC_ERROR;
    return { ok: false, error };
  }
  if (!isRecord(body) || !Array.isArray(body.photos)) {
    return { ok: false, error: GENERIC_ERROR };
  }
  return { ok: true, photos: body.photos.map(toGridPhoto).filter((photo) => photo !== null) };
}
