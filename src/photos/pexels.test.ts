import { describe, it, expect } from 'vitest';
import { PEXELS_PHOTO_IDS, isPexelsPhotoId, pexelsImageUrl, pexelsPageUrl } from './pexels';

describe('pexelsImageUrl', () => {
  it('builds the compressed 1200px image URL', () => {
    expect(pexelsImageUrl('7322361')).toBe(
      'https://images.pexels.com/photos/7322361/pexels-photo-7322361.jpeg?auto=compress&cs=tinysrgb&w=1200',
    );
  });
});

describe('pexelsPageUrl', () => {
  it('links to the photo page on Pexels', () => {
    expect(pexelsPageUrl('7322361')).toBe('https://www.pexels.com/photo/7322361/');
  });
});

describe('isPexelsPhotoId', () => {
  it.each(['7322361', '1', '40513226'])('accepts %s', (id) => {
    expect(isPexelsPhotoId(id)).toBe(true);
  });

  it.each(['', 'abc', '12a', '-1', '0', '1.5', ' 123', '123/../4', '1234567890123'])(
    'rejects %j',
    (id) => {
      expect(isPexelsPhotoId(id)).toBe(false);
    },
  );
});

describe('PEXELS_PHOTO_IDS', () => {
  it('lists the 28 photos, each once, all valid IDs', () => {
    expect(PEXELS_PHOTO_IDS).toHaveLength(28);
    expect(new Set(PEXELS_PHOTO_IDS).size).toBe(28);
    expect(PEXELS_PHOTO_IDS.every(isPexelsPhotoId)).toBe(true);
  });
});
