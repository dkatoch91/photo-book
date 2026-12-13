import type { PhotoStatus } from './photos/bookPhotos';

export type PageSummary = { pageNumber: number; pageCount: number; photoCount: number; template: string };

export function describePage(page: PageSummary | null): string {
  if (page === null) {
    return 'Blank page.';
  }
  const photos = page.photoCount === 1 ? '1 photo' : `${page.photoCount} photos`;
  return `Page ${page.pageNumber} of ${page.pageCount}: ${photos} in a ${page.template} layout.`;
}

export function photoButtonLabel(index: number, count: number, status: PhotoStatus, caption: string | null): string {
  const position = `${index + 1} of ${count}`;
  if (status === 'loading') {
    return `Photo ${position} is still loading`;
  }
  if (status === 'failed') {
    return `Photo ${position} could not be loaded. Retry`;
  }
  return caption ? `Open photo: ${caption}` : `Open photo ${position} on this page`;
}
