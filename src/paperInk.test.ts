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

  it.each(['#6e6e6e', '#777777', '#808080', '#8a8a8a', '#7a6f8f', '#3f8f8f'])(
    'puts a plate behind captions on mid-tone %s paper, where neither ink reaches 4.5:1',
    (paper) => {
      const ink = paperInk(paper);
      expect(contrastRatio(LIGHT_PAPER_INK.caption, paper)).toBeLessThan(AA_TEXT);
      expect(contrastRatio(DARK_PAPER_INK.caption, paper)).toBeLessThan(AA_TEXT);
      expect(ink.plate).toEqual(expect.any(String));
      expect(contrastRatio(ink.caption, ink.plate ?? paper)).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it.each([...LIGHT_PAPERS, ...DARK_PAPERS])('needs no plate on $name paper', ({ value }) => {
    expect(paperInk(value).plate).toBeNull();
  });

  it('keeps captions at 4.5:1 and the retry icon at 3:1 on every grey, with or without a plate', () => {
    const greys = Array.from({ length: 256 }, (_, level) => `#${level.toString(16).padStart(2, '0').repeat(3)}`);
    const tooFaint = greys.filter((paper) => {
      const ink = paperInk(paper);
      const behindText = ink.plate ?? paper;
      return (
        (contrastRatio(ink.caption, behindText) ?? 0) < AA_TEXT || (contrastRatio(ink.retry, behindText) ?? 0) < 3
      );
    });
    expect(tooFaint).toEqual([]);
  });
});

