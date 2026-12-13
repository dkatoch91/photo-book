import { describe, it, expect } from 'vitest';
import { DARK_PAPER_INK, LIGHT_PAPER_INK, contrastRatio, paperInk } from './paperInk';
import { DARK_PAPERS, LIGHT_PAPERS } from './pageStyle';

const AA_TEXT = 4.5;

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrastRatio('#4a3f33', '#4a3f33')).toBeCloseTo(1);
  });

  it('is the same whichever colour comes first', () => {
    expect(contrastRatio('#1f2a44', '#fdfbf6')).toBeCloseTo(contrastRatio('#fdfbf6', '#1f2a44') ?? Number.NaN);
  });

  it('accepts shorthand hex', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21);
  });

  it('returns null for something that is not a hex colour', () => {
    expect(contrastRatio('teal', '#ffffff')).toBeNull();
  });
});

describe('paperInk', () => {
  it.each(LIGHT_PAPERS)('uses dark ink on $name paper', ({ value }) => {
    expect(paperInk(value)).toBe(LIGHT_PAPER_INK);
  });

  it.each(DARK_PAPERS)('uses light ink on $name paper', ({ value }) => {
    expect(paperInk(value)).toBe(DARK_PAPER_INK);
  });

  it.each([...LIGHT_PAPERS, ...DARK_PAPERS])('keeps captions on $name paper at WCAG AA contrast', ({ value }) => {
    expect(contrastRatio(paperInk(value).caption, value)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('picks light ink for a dark custom colour and dark ink for a light one', () => {
    expect(paperInk('#101010')).toBe(DARK_PAPER_INK);
    expect(paperInk('#f0f0f0')).toBe(LIGHT_PAPER_INK);
  });

  it('falls back to dark ink for an unreadable colour', () => {
    expect(paperInk('not a colour')).toBe(LIGHT_PAPER_INK);
  });
});
