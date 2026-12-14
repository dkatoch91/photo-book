import { describe, it, expect } from 'vitest';
import { contrast, flatten, parseColor, readColorTokens } from './colorTokens';

describe('parseColor', () => {
  it('reads six- and three-digit hex', () => {
    expect(parseColor('#4f46e5')).toEqual({ r: 79, g: 70, b: 229, a: 1 });
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
  });

  it('reads rgb() and rgba()', () => {
    expect(parseColor('rgb(1, 2, 3)')).toEqual({ r: 1, g: 2, b: 3, a: 1 });
    expect(parseColor('rgba(255, 255, 255, 0.45)')).toEqual({ r: 255, g: 255, b: 255, a: 0.45 });
  });

  it('reads transparent', () => {
    expect(parseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it('rejects anything else', () => {
    expect(parseColor('0 4px 12px black')).toBeNull();
    expect(parseColor('#12')).toBeNull();
  });
});

describe('flatten', () => {
  it('blends a translucent colour over an opaque one', () => {
    expect(flatten({ r: 0, g: 0, b: 0, a: 0.5 }, { r: 255, g: 255, b: 255, a: 1 })).toEqual({
      r: 127.5,
      g: 127.5,
      b: 127.5,
      a: 1,
    });
  });

  it('leaves an opaque colour as it is', () => {
    const red = { r: 255, g: 0, b: 0, a: 1 };
    expect(flatten(red, { r: 0, g: 0, b: 0, a: 1 })).toEqual(red);
  });
});

describe('contrast', () => {
  it('is 21 for black on white, either way round', () => {
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const white = { r: 255, g: 255, b: 255, a: 1 };
    expect(contrast(black, white)).toBeCloseTo(21);
    expect(contrast(white, black)).toBeCloseTo(21);
  });
});

describe('readColorTokens', () => {
  const css = `
    :root {
      --plain: #ffffff;
      --paired: light-dark(#000000, rgba(255, 255, 255, 0.5));
      --alias: var(--paired);
      --space-1: 4px;
      --shadow: 0 1px 2px light-dark(red, blue);
    }
    .other { --ignored: #123456; }
  `;

  it('takes the light side of light-dark() for the light theme', () => {
    expect(readColorTokens(css, 'light')).toEqual({
      plain: { r: 255, g: 255, b: 255, a: 1 },
      paired: { r: 0, g: 0, b: 0, a: 1 },
      alias: { r: 0, g: 0, b: 0, a: 1 },
    });
  });

  it('takes the dark side for the dark theme and follows var() aliases', () => {
    const tokens = readColorTokens(css, 'dark');
    expect(tokens.paired).toEqual({ r: 255, g: 255, b: 255, a: 0.5 });
    expect(tokens.alias).toEqual(tokens.paired);
  });

  it('skips tokens that are not colours and tokens outside :root', () => {
    const tokens = readColorTokens(css, 'light');
    expect(Object.keys(tokens)).not.toContain('space-1');
    expect(Object.keys(tokens)).not.toContain('shadow');
    expect(Object.keys(tokens)).not.toContain('ignored');
  });
});
