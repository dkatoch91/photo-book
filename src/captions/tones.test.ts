import { describe, it, expect } from 'vitest';
import { DEFAULT_TONE, TONES, isTone } from './tones';

describe('tones', () => {
  it('offers warm, playful and poetic, defaulting to warm', () => {
    expect(TONES).toEqual(['warm', 'playful', 'poetic']);
    expect(DEFAULT_TONE).toBe('warm');
  });

  it.each(['warm', 'playful', 'poetic'])('accepts %s', (tone) => {
    expect(isTone(tone)).toBe(true);
  });

  it.each(['Warm', 'sad', '', 'warm ', null, 1])('rejects %j', (tone) => {
    expect(isTone(tone)).toBe(false);
  });
});
