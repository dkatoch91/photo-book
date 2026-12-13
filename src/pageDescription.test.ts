import { describe, it, expect } from 'vitest';
import { describePage, photoButtonLabel } from './pageDescription';

describe('describePage', () => {
  it('names the page, the photo count and the template', () => {
    expect(describePage({ pageNumber: 3, pageCount: 7, photoCount: 4, template: 'mosaic' })).toBe(
      'Page 3 of 7: 4 photos in a mosaic layout.',
    );
  });

  it('uses the singular for one photo', () => {
    expect(describePage({ pageNumber: 1, pageCount: 1, photoCount: 1, template: 'single' })).toBe(
      'Page 1 of 1: 1 photo in a single layout.',
    );
  });

  it('describes a blank page', () => {
    expect(describePage(null)).toBe('Blank page.');
  });
});

describe('photoButtonLabel', () => {
  it('uses the caption when there is one', () => {
    expect(photoButtonLabel(0, 4, 'loaded', 'Grandma laughing on the porch.')).toBe(
      'Open photo: Grandma laughing on the porch.',
    );
  });

  it('numbers the photo when there is no caption yet', () => {
    expect(photoButtonLabel(1, 4, 'loaded', null)).toBe('Open photo 2 of 4 on this page');
  });

  it('says when a photo is still loading', () => {
    expect(photoButtonLabel(1, 4, 'loading', null)).toBe('Photo 2 of 4 is still loading');
  });

  it('offers a retry when a photo failed to load', () => {
    expect(photoButtonLabel(2, 4, 'failed', null)).toBe('Photo 3 of 4 could not be loaded. Retry');
  });
});
