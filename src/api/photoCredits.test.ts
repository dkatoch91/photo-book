import { describe, it, expect } from 'vitest';
import { creditSiteName, sourceFooter } from './photoCredits';

describe('creditSiteName', () => {
  it('credits Pixabay photos to Pixabay', () => {
    expect(creditSiteName('pixabay')).toBe('Pixabay');
  });

  it('credits Picsum photos to Unsplash, where they come from', () => {
    expect(creditSiteName('picsum')).toBe('Unsplash');
  });
});

describe('sourceFooter', () => {
  it('names Pixabay when every photo is from Pixabay', () => {
    expect(sourceFooter([{ source: 'pixabay' }, { source: 'pixabay' }])).toBe('Images from Pixabay');
  });

  it('names Picsum when the server fell back to it', () => {
    expect(sourceFooter([{ source: 'picsum' }])).toBe('Images from Lorem Picsum');
  });

  it('names both if the photos are mixed', () => {
    expect(sourceFooter([{ source: 'pixabay' }, { source: 'picsum' }])).toBe(
      'Images from Pixabay and Lorem Picsum',
    );
  });

  it('says nothing when there are no photos', () => {
    expect(sourceFooter([])).toBe('');
  });
});
