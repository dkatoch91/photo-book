import type { PageCaption } from './drawCaption';
import type { PhotoStatus } from './photos/bookPhotos';

export type BookStatus = {
  photos: PhotoStatus[];
  captions: PageCaption['status'][];
  captionsUnavailable: boolean;
};

export type MoveAnnouncement = { message: string; status: string; count: number };

function photoCount(count: number): string {
  return count === 1 ? '1 photo' : `${count} photos`;
}

function countOf<T>(items: readonly T[], value: T): number {
  return items.filter((item) => item === value).length;
}

export function movedMessage(toIndex: number, count: number): string {
  return `Moved to position ${toIndex + 1} of ${count}`;
}

export function positionOnPage(index: number, count: number): string {
  return `Position ${index + 1} of ${count} on this page`;
}

export function bookStatusMessage({ photos, captions, captionsUnavailable }: BookStatus): string {
  const loadingPhotos = countOf(photos, 'loading');
  const failedPhotos = countOf(photos, 'failed');
  if (photos.length === 0) {
    return '';
  }
  if (loadingPhotos > 0) {
    return `Loading ${photoCount(loadingPhotos)}…`;
  }
  if (captions.includes('loading')) {
    return 'Loading captions…';
  }
  if (captionsUnavailable) {
    return 'Captions unavailable';
  }
  if (failedPhotos > 0) {
    return `${photoCount(failedPhotos)} couldn't load`;
  }
  return captions.includes('error') ? "Some captions couldn't load" : 'Captions ready';
}

// A live region only speaks when its text changes, so every other move gets a trailing
// no-break space: two moves to the same position are then both announced.
export function liveRegionText(status: string, lastMove: MoveAnnouncement | null): string {
  if (lastMove === null || lastMove.status !== status) {
    return status;
  }
  return lastMove.count % 2 === 1 ? `${lastMove.message}\u00a0` : lastMove.message;
}
