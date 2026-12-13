import { describe, it, expect } from 'vitest';
import { TONES } from '../src/captions/tones.ts';
import { BANNED_PHRASES } from './checkCaption.ts';
import { CAPTION_PROMPT_TEMPLATE, LEGACY_CAPTION_PROMPT, buildCaptionPrompt } from './captionPrompt.ts';

describe('buildCaptionPrompt', () => {
  it.each(TONES)('fills in the %s tone', (tone) => {
    const prompt = buildCaptionPrompt(tone);

    expect(prompt).toContain(`Tone: ${tone}\n`);
    expect(prompt).not.toContain('{tone}');
  });

  it('keeps the rest of the template unchanged', () => {
    expect(buildCaptionPrompt('warm')).toBe(CAPTION_PROMPT_TEMPLATE.replace('{tone}', 'warm'));
  });
});

describe('CAPTION_PROMPT_TEMPLATE', () => {
  it('has exactly one {tone} placeholder', () => {
    expect(CAPTION_PROMPT_TEMPLATE.split('{tone}')).toHaveLength(2);
  });

  it('bans every phrase the automatic checks look for', () => {
    const neverUseLine = CAPTION_PROMPT_TEMPLATE.split('\n')
      .slice(CAPTION_PROMPT_TEMPLATE.split('\n').findIndex((line) => line.includes('Never use:')))
      .slice(0, 2)
      .join(' ');

    for (const phrase of BANNED_PHRASES) {
      expect(neverUseLine).toContain(phrase);
    }
  });

  it('asks for the same 8 to 16 words the checks enforce', () => {
    expect(CAPTION_PROMPT_TEMPLATE).toContain('8 to 16 words');
  });
});

describe('LEGACY_CAPTION_PROMPT', () => {
  it('is the previous prompt, kept for comparisons', () => {
    expect(LEGACY_CAPTION_PROMPT).toContain('Describe only what is visible in the photo.');
    expect(LEGACY_CAPTION_PROMPT).not.toContain('{tone}');
  });
});
