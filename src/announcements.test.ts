import { describe, it, expect } from 'vitest';
import { bookStatusMessage, liveRegionText, movedMessage, positionOnPage } from './announcements';
import type { BookStatus } from './announcements';

const READY: BookStatus = { photos: ['loaded', 'loaded'], captions: ['done', 'done'], captionsUnavailable: false };

describe('movedMessage', () => {
  it('gives the new position counted from 1', () => {
    expect(movedMessage(2, 4)).toBe('Moved to position 3 of 4');
  });
});

describe('positionOnPage', () => {
  it('counts from 1', () => {
    expect(positionOnPage(0, 4)).toBe('Position 1 of 4 on this page');
  });
});

describe('bookStatusMessage', () => {
  it('counts the photos still loading', () => {
    expect(bookStatusMessage({ ...READY, photos: ['loading', 'loaded', 'loading', 'loading'] })).toBe(
      'Loading 3 photos…',
    );
  });

  it('uses the singular for one photo loading', () => {
    expect(bookStatusMessage({ ...READY, photos: ['loading', 'loaded'] })).toBe('Loading 1 photo…');
  });

  it('says captions are loading once the photos are in', () => {
    expect(bookStatusMessage({ ...READY, captions: ['done', 'loading'] })).toBe('Loading captions…');
  });

  it('says captions are unavailable when the caption server is down', () => {
    expect(bookStatusMessage({ ...READY, captions: ['error', 'error'], captionsUnavailable: true })).toBe(
      'Captions unavailable',
    );
  });

  it('counts photos that could not load', () => {
    expect(bookStatusMessage({ ...READY, photos: ['failed', 'loaded', 'failed'] })).toBe(
      "2 photos couldn't load",
    );
  });

  it('mentions captions that could not load for another reason', () => {
    expect(bookStatusMessage({ ...READY, captions: ['done', 'error'] })).toBe("Some captions couldn't load");
  });

  it('says captions are ready when everything has loaded', () => {
    expect(bookStatusMessage(READY)).toBe('Captions ready');
  });

  it('ignores photos that have no caption to show', () => {
    expect(bookStatusMessage({ ...READY, captions: ['done', 'none'] })).toBe('Captions ready');
  });

  it('says nothing for an empty spread', () => {
    expect(bookStatusMessage({ photos: [], captions: [], captionsUnavailable: false })).toBe('');
  });
});

describe('liveRegionText', () => {
  it('shows the book status when nothing has moved', () => {
    expect(liveRegionText('Captions ready', null)).toBe('Captions ready');
  });

  it('shows the last move while the book status is unchanged', () => {
    expect(liveRegionText('Captions ready', { message: 'Moved to position 2 of 4', status: 'Captions ready', count: 2 })).toBe(
      'Moved to position 2 of 4',
    );
  });

  it('goes back to the book status once it changes after a move', () => {
    expect(
      liveRegionText('Loading captions…', { message: 'Moved to position 2 of 4', status: 'Captions ready', count: 1 }),
    ).toBe('Loading captions…');
  });

  it('makes back-to-back identical moves differ so both are announced', () => {
    const status = 'Captions ready';
    const first = liveRegionText(status, { message: 'Moved to position 2 of 4', status, count: 1 });
    const second = liveRegionText(status, { message: 'Moved to position 2 of 4', status, count: 2 });

    expect(first).not.toBe(second);
    expect(first.trim()).toBe(second.trim());
  });
});
