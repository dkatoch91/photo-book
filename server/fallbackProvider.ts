import { PhotoProviderError } from './photoProvider.ts';
import type { PhotoProvider } from './photoProvider.ts';
import { createPicsumProvider } from './picsumProvider.ts';
import { createPixabayProvider } from './pixabayProvider.ts';

function describeFailure(error: unknown): string {
  return error instanceof PhotoProviderError ? error.kind : 'unexpected error';
}

function combinedError(primaryError: unknown, fallbackError: unknown): PhotoProviderError {
  for (const error of [fallbackError, primaryError]) {
    if (error instanceof PhotoProviderError && error.kind === 'rate_limited') {
      return error;
    }
  }
  return new PhotoProviderError('unavailable');
}

export function createFallbackProvider(
  primary: PhotoProvider | null,
  fallback: PhotoProvider,
): PhotoProvider {
  return {
    async search(query, count) {
      let primaryError: unknown = null;
      if (primary) {
        try {
          const photos = await primary.search(query, count);
          if (photos.length > 0) {
            return photos;
          }
          console.error('Primary photo provider found no photos; using the fallback.');
        } catch (error: unknown) {
          primaryError = error;
          console.error(`Primary photo provider failed (${describeFailure(error)}); using the fallback.`);
        }
      }

      try {
        return await fallback.search(query, count);
      } catch (error: unknown) {
        throw combinedError(primaryError, error);
      }
    },
  };
}

export function createPhotoProvider({
  pixabayApiKey,
  fetchFn = fetch,
}: {
  pixabayApiKey: string | undefined;
  fetchFn?: typeof fetch;
}): PhotoProvider {
  const pixabay = pixabayApiKey ? createPixabayProvider({ apiKey: pixabayApiKey, fetchFn }) : null;
  return createFallbackProvider(pixabay, createPicsumProvider({ fetchFn }));
}
