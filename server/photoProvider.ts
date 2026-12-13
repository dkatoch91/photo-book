export type PhotoSource = 'pixabay' | 'picsum';

export type ProviderPhoto = {
  id: string;
  imageUrl: string;
  width: number;
  height: number;
  alt: string;
  creditName: string;
  creditUrl: string;
  source: PhotoSource;
};

export interface PhotoProvider {
  search(query: string, count: number): Promise<ProviderPhoto[]>;
}

export type PhotoProviderErrorKind = 'rate_limited' | 'unavailable';

export class PhotoProviderError extends Error {
  readonly kind: PhotoProviderErrorKind;
  readonly retryAfterSeconds: number | undefined;

  constructor(kind: PhotoProviderErrorKind, retryAfterSeconds?: number) {
    super(`Photo search failed: ${kind}`);
    this.name = 'PhotoProviderError';
    this.kind = kind;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export const MAX_IMAGE_SIDE = 1280;

export function fitWithin(width: number, height: number, maxSide = MAX_IMAGE_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new PhotoProviderError('unavailable');
  }
}
