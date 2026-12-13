import { describe, it, expect } from 'vitest';
import { ELLIPSIS, wrapCaption } from './wrapCaption';

const measure = (text: string) => text.length;
const WIDTH = 12;

describe('wrapCaption', () => {
  it('keeps short text on one line', () => {
    expect(wrapCaption('Porch light.', WIDTH, 2, measure)).toEqual(['Porch light.']);
  });

  it('wraps at word boundaries', () => {
    expect(wrapCaption('Sunday light on the porch', WIDTH, 2, measure)).toEqual(['Sunday light', 'on the porch']);
  });

  it('keeps every line within the width', () => {
    const lines = wrapCaption('Sunday light on the porch.', WIDTH, 2, measure);

    expect(lines.every((line) => measure(line) <= WIDTH)).toBe(true);
  });

  it('adds no ellipsis when the text fits exactly in two lines', () => {
    const lines = wrapCaption('Sunday light on the porch!', 13, 2, measure);

    expect(lines).toEqual(['Sunday light', 'on the porch!']);
    expect(lines.join('')).not.toContain(ELLIPSIS);
  });

  it('truncates with an ellipsis after two lines', () => {
    const lines = wrapCaption('Sunday light on the porch, and the kettle still warm.', WIDTH, 2, measure);

    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('Sunday light');
    expect(lines[1].endsWith(ELLIPSIS)).toBe(true);
    expect(measure(lines[1])).toBeLessThanOrEqual(WIDTH);
  });

  it('puts as much of the next text as fits before the ellipsis', () => {
    expect(wrapCaption('aa bb cc dd ee', 5, 2, measure)).toEqual(['aa bb', 'cc d…']);
  });

  it('truncates after one line when only one line is allowed', () => {
    expect(wrapCaption('Sunday light on the porch.', WIDTH, 1, measure)).toEqual(['Sunday ligh…']);
  });

  it('truncates a single word wider than the line', () => {
    const lines = wrapCaption('Supercalifragilistic smiles', 8, 2, measure);

    expect(lines).toEqual(['Superca…']);
  });

  it('collapses extra spaces and line breaks', () => {
    expect(wrapCaption('  Porch \n light.  ', WIDTH, 2, measure)).toEqual(['Porch light.']);
  });

  it.each([
    ['empty text', '', 2],
    ['only spaces', '   ', 2],
    ['no lines allowed', 'Porch light.', 0],
  ])('returns no lines for %s', (_, text, maxLines) => {
    expect(wrapCaption(text, WIDTH, maxLines, measure)).toEqual([]);
  });

  it('returns no lines when even the ellipsis does not fit', () => {
    expect(wrapCaption('Porch light.', 0, 2, measure)).toEqual([]);
  });
});
