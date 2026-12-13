import { PhotoProviderError } from './photoProvider.ts';
import type { PhotoProvider, ProviderPhoto } from './photoProvider.ts';

const QUERY = 'family';
const DEFAULT_COUNT = 20;
const MAX_COUNT = 200;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export type JsonResponse = {
  status: number;
  headers?: Record<string, string>;
  body: unknown;
};

type CachedSearch = { requested: number; photos: ProviderPhoto[]; fetchedAt: number };
type CachedPhoto = { photo: ProviderPhoto; fetchedAt: number };

const BAD_COUNT: JsonResponse = {
  status: 400,
  body: { error: `count must be a whole number from 1 to ${MAX_COUNT}.` },
};

function parseCount(countParam: string | null): number | null {
  if (countParam === null) {
    return DEFAULT_COUNT;
  }
  if (!/^\d+$/.test(countParam)) {
    return null;
  }
  const count = Number(countParam);
  return count >= 1 ? Math.min(count, MAX_COUNT) : null;
}

function errorResponse(error: unknown): JsonResponse {
  if (error instanceof PhotoProviderError && error.kind === 'rate_limited') {
    const wait = error.retryAfterSeconds;
    return {
      status: 429,
      ...(wait ? { headers: { 'Retry-After': String(wait) } } : {}),
      body: {
        error: wait
          ? `The photo service is busy. Please try again in ${wait} seconds.`
          : 'The photo service is busy. Please try again shortly.',
      },
    };
  }
  if (error instanceof PhotoProviderError) {
    return { status: 502, body: { error: 'Could not load photos right now.' } };
  }
  console.error('Unexpected photos error:', error instanceof Error ? error.name : typeof error);
  return { status: 500, body: { error: 'Something went wrong.' } };
}

export function createPhotosHandler(
  provider: PhotoProvider,
  { now = Date.now }: { now?: () => number } = {},
) {
  let cached: CachedSearch | null = null;
  let inFlight: { requested: number; search: Promise<ProviderPhoto[]> } | null = null;
  const photosById = new Map<string, CachedPhoto>();

  function isFresh(fetchedAt: number): boolean {
    return now() - fetchedAt < CACHE_TTL_MS;
  }

  function remember(requested: number, photos: ProviderPhoto[]): void {
    const fetchedAt = now();
    cached = { requested, photos, fetchedAt };
    for (const photo of photos) {
      photosById.set(photo.id, { photo, fetchedAt });
    }
  }

  async function searchPhotos(count: number): Promise<ProviderPhoto[]> {
    if (cached && isFresh(cached.fetchedAt) && cached.requested >= count) {
      return cached.photos.slice(0, count);
    }
    if (!inFlight || inFlight.requested < count) {
      const search = provider.search(QUERY, count);
      inFlight = { requested: count, search };
      search
        .then((photos) => remember(count, photos), () => {})
        .finally(() => {
          if (inFlight?.search === search) {
            inFlight = null;
          }
        });
    }
    return (await inFlight.search).slice(0, count);
  }

  async function handlePhotosRequest(countParam: string | null): Promise<JsonResponse> {
    const count = parseCount(countParam);
    if (count === null) {
      return BAD_COUNT;
    }
    try {
      return { status: 200, body: { photos: await searchPhotos(count) } };
    } catch (error: unknown) {
      return errorResponse(error);
    }
  }

  function findPhoto(id: string): ProviderPhoto | undefined {
    const entry = photosById.get(id);
    if (!entry || !isFresh(entry.fetchedAt)) {
      return undefined;
    }
    return entry.photo;
  }

  return { handlePhotosRequest, findPhoto };
}
