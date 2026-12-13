// Shared by the app and the caption server so the dropdown and validation agree.
export const TONES = ['warm', 'playful', 'poetic'] as const;
export type Tone = (typeof TONES)[number];
export const DEFAULT_TONE: Tone = 'warm';

export function isTone(value: unknown): value is Tone {
  return TONES.some((tone) => tone === value);
}
