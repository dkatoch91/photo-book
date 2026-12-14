/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { contrast, flatten, parseColor, readColorTokens } from './colorTokens';
import type { Rgba, ThemeName } from './colorTokens';
import { DARK_PAPERS, LIGHT_PAPERS } from '../pageStyle';

// Vitest replaces imported CSS with an empty string, so read the stylesheet from disk.
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const TEXT = 4.5;
const NON_TEXT = 3;
const THEMES: ThemeName[] = ['light', 'dark'];
const PAPERS = [...LIGHT_PAPERS, ...DARK_PAPERS];

type Pair = { what: string; foreground: string; background: string; minimum: number };

const PAIRS: Pair[] = [
  ...['bg', 'surface', 'surface-raised', 'surface-hover'].map((background) => ({
    what: `body text on ${background}`,
    foreground: 'text',
    background,
    minimum: TEXT,
  })),
  ...['bg', 'surface', 'surface-raised'].map((background) => ({
    what: `muted text on ${background}`,
    foreground: 'text-muted',
    background,
    minimum: TEXT,
  })),
  { what: 'error text on its notice', foreground: 'error', background: 'error-soft', minimum: TEXT },
  { what: 'text on an accent fill (selected template, move buttons)', foreground: 'on-accent', background: 'accent', minimum: TEXT },
  { what: 'text on a hovered accent fill', foreground: 'on-accent', background: 'accent-hover', minimum: TEXT },
  { what: 'selected template fill against the picker track', foreground: 'accent', background: 'bg', minimum: NON_TEXT },
  ...['bg', 'surface', 'surface-raised', 'surface-hover'].map((background) => ({
    what: `form field border on ${background}`,
    foreground: 'control-border',
    background,
    minimum: NON_TEXT,
  })),
  { what: 'switch track (off) on the sidebar', foreground: 'switch-track', background: 'surface', minimum: NON_TEXT },
  { what: 'switch knob on its track (off)', foreground: 'switch-knob', background: 'switch-track', minimum: NON_TEXT },
  { what: 'switch track (on) on the sidebar', foreground: 'accent', background: 'surface', minimum: NON_TEXT },
  { what: 'switch knob on its track (on)', foreground: 'on-accent', background: 'accent', minimum: NON_TEXT },
  { what: 'paper swatch outline on the sidebar', foreground: 'swatch-border', background: 'surface', minimum: NON_TEXT },
  ...['bg', 'surface', 'surface-raised'].map((background) => ({
    what: `focus ring on ${background}`,
    foreground: 'focus-ring',
    background,
    minimum: NON_TEXT,
  })),
];

function tokensFor(theme: ThemeName): Record<string, Rgba> {
  return readColorTokens(css, theme);
}

function token(tokens: Record<string, Rgba>, name: string): Rgba {
  const value = tokens[`color-${name}`] ?? tokens[name];
  if (!value) {
    throw new Error(`index.css has no colour token --color-${name} or --${name}`);
  }
  return value;
}

function paper(value: string): Rgba {
  const colour = parseColor(value);
  if (!colour) {
    throw new Error(`Unreadable paper colour ${value}`);
  }
  return colour;
}

function pairContrast(tokens: Record<string, Rgba>, { foreground, background }: Pair): number {
  const behind = flatten(token(tokens, background), token(tokens, 'bg'));
  return contrast(flatten(token(tokens, foreground), behind), behind);
}

describe.each(THEMES)('%s theme colour tokens', (theme) => {
  const tokens = tokensFor(theme);

  it.each(PAIRS)('$what reaches $minimum:1', (pair) => {
    expect(pairContrast(tokens, pair)).toBeGreaterThanOrEqual(pair.minimum);
  });

  it('keeps overlay text readable on the enlarged-photo backdrop', () => {
    const backdrop = flatten(token(tokens, 'overlay-backdrop'), token(tokens, 'bg'));
    expect(contrast(token(tokens, 'overlay-text'), backdrop)).toBeGreaterThanOrEqual(TEXT);
  });

  it('outlines form fields in the enlarged view against the backdrop', () => {
    const backdrop = flatten(token(tokens, 'overlay-backdrop'), token(tokens, 'bg'));
    const edge = Math.max(
      contrast(token(tokens, 'surface-raised'), backdrop),
      contrast(flatten(token(tokens, 'control-border'), backdrop), backdrop),
    );
    expect(edge).toBeGreaterThanOrEqual(NON_TEXT);
  });

  describe.each(PAPERS)('on $name paper', ({ value }) => {
    const page = paper(value);

    it('shows the two-tone focus ring at 3:1 or more', () => {
      const inner = token(tokens, 'focus-ring-inner');
      const outer = token(tokens, 'focus-ring-outer');
      expect(contrast(inner, outer)).toBeGreaterThanOrEqual(NON_TEXT);
      expect(Math.max(contrast(inner, page), contrast(outer, page))).toBeGreaterThanOrEqual(NON_TEXT);
    });

    it('shows the move buttons at 3:1 or more', () => {
      const fill = token(tokens, 'accent');
      const rim = token(tokens, 'on-accent');
      expect(Math.max(contrast(fill, page), contrast(rim, page))).toBeGreaterThanOrEqual(NON_TEXT);
    });
  });
});
