import { PhotoProviderError, fitWithin, isRecord, readJson } from './photoProvider.ts';
import type { PhotoProvider, ProviderPhoto } from './photoProvider.ts';

const API_URL = 'https://pixabay.com/api/';
const MIN_PER_PAGE = 3;
const MAX_PER_PAGE = 200;

type PixabayOptions = { apiKey: string; fetchFn?: typeof fetch; maxPerPage?: number };
type PixabayPage = { hits: unknown[]; totalHits: number };

function stringField(hit: Record<string, unknown>, field: string): string | null {
  const value = hit[field];
  return typeof value === 'string' && value !== '' ? value : null;
}

function numberField(hit: Record<string, unknown>, field: string): number | null {
  const value = hit[field];
  return typeof value === 'number' && value > 0 ? value : null;
}

function chooseImage(hit: Record<string, unknown>) {
  const large = stringField(hit, 'largeImageURL');
  const width = numberField(hit, 'imageWidth');
  const height = numberField(hit, 'imageHeight');
  if (large && width && height) {
    return { imageUrl: large, ...fitWithin(width, height) };
  }

  const webformat = stringField(hit, 'webformatURL');
  const webWidth = numberField(hit, 'webformatWidth');
  const webHeight = numberField(hit, 'webformatHeight');
  if (webformat && webWidth && webHeight) {
    return { imageUrl: webformat, width: webWidth, height: webHeight };
  }
  return null;
}

function toPhoto(hit: unknown): ProviderPhoto | null {
  if (!isRecord(hit) || typeof hit.id !== 'number') {
    return null;
  }
  const image = chooseImage(hit);
  const creditUrl = stringField(hit, 'pageURL');
  if (!image || !creditUrl) {
    return null;
  }
  return {
    id: `pixabay-${hit.id}`,
    ...image,
    alt: stringField(hit, 'tags') ?? 'Photo from Pixabay',
    creditName: stringField(hit, 'user') ?? 'Pixabay',
    creditUrl,
    source: 'pixabay',
  };
}

function rateLimitError(response: Response): PhotoProviderError {
  const reset = Number(response.headers.get('x-ratelimit-reset'));
  return new PhotoProviderError('rate_limited', Number.isFinite(reset) && reset > 0 ? reset : undefined);
}

export function createPixabayProvider({
  apiKey,
  fetchFn = fetch,
  maxPerPage = MAX_PER_PAGE,
}: PixabayOptions): PhotoProvider {
  async function fetchPage(query: string, perPage: number, page: number): Promise<PixabayPage> {
    const url = new URL(API_URL);
    url.search = new URLSearchParams({
      key: apiKey,
      q: query,
      image_type: 'photo',
      safesearch: 'true',
      per_page: String(perPage),
      page: String(page),
    }).toString();

    let response: Response;
    try {
      response = await fetchFn(url.href);
    } catch {
      throw new PhotoProviderError('unavailable');
    }
    if (response.status === 429) {
      throw rateLimitError(response);
    }
    if (!response.ok) {
      console.error(`Pixabay search failed with status ${response.status}`);
      throw new PhotoProviderError('unavailable');
    }

    const body = await readJson(response);
    if (!isRecord(body) || !Array.isArray(body.hits) || typeof body.totalHits !== 'number') {
      throw new PhotoProviderError('unavailable');
    }
    return { hits: body.hits, totalHits: body.totalHits };
  }

  return {
    async search(query, count) {
      const perPage = Math.min(maxPerPage, Math.max(MIN_PER_PAGE, count));
      const photos: ProviderPhoto[] = [];

      for (let page = 1; photos.length < count; page++) {
        const { hits, totalHits } = await fetchPage(query, perPage, page);
        photos.push(...hits.map(toPhoto).filter((photo) => photo !== null));
        if (hits.length < perPage || page * perPage >= totalHits) {
          break;
        }
      }
      return photos.slice(0, count);
    },
  };
}
