import { PhotoProviderError, fitWithin, isRecord, readJson } from './photoProvider.ts';
import type { PhotoProvider, ProviderPhoto } from './photoProvider.ts';

const LIST_URL = 'https://picsum.photos/v2/list';
const MAX_PER_PAGE = 100;

type PicsumOptions = { fetchFn?: typeof fetch; maxPerPage?: number };

function toPhoto(item: unknown): ProviderPhoto | null {
  if (!isRecord(item)) {
    return null;
  }
  const { id, author, width, height, url } = item;
  if (
    typeof id !== 'string' ||
    typeof author !== 'string' ||
    typeof width !== 'number' ||
    typeof height !== 'number' ||
    typeof url !== 'string'
  ) {
    return null;
  }
  const size = fitWithin(width, height);
  return {
    id: `picsum-${id}`,
    imageUrl: `https://picsum.photos/id/${encodeURIComponent(id)}/${size.width}/${size.height}`,
    ...size,
    alt: `Photo by ${author}`,
    creditName: author,
    creditUrl: url,
    source: 'picsum',
  };
}

// Picsum has no search, so the query is ignored and its general photo list is used.
export function createPicsumProvider({
  fetchFn = fetch,
  maxPerPage = MAX_PER_PAGE,
}: PicsumOptions = {}): PhotoProvider {
  async function fetchPage(limit: number, page: number): Promise<unknown[]> {
    let response: Response;
    try {
      response = await fetchFn(`${LIST_URL}?page=${page}&limit=${limit}`);
    } catch {
      throw new PhotoProviderError('unavailable');
    }
    if (!response.ok) {
      console.error(`Picsum list failed with status ${response.status}`);
      throw new PhotoProviderError('unavailable');
    }
    const body = await readJson(response);
    if (!Array.isArray(body)) {
      throw new PhotoProviderError('unavailable');
    }
    return body;
  }

  return {
    async search(_query, count) {
      const limit = Math.min(maxPerPage, count);
      const photos: ProviderPhoto[] = [];

      for (let page = 1; photos.length < count; page++) {
        const items = await fetchPage(limit, page);
        photos.push(...items.map(toPhoto).filter((photo) => photo !== null));
        if (items.length < limit) {
          break;
        }
      }
      return photos.slice(0, count);
    },
  };
}
