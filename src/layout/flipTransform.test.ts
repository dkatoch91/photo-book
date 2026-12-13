import { describe, it, expect } from 'vitest';
import { flipTransform, toCssTransform } from './flipTransform';

describe('flipTransform', () => {
  it('moves and scales the final box back onto the starting box', () => {
    const from = { left: 100, top: 50, width: 200, height: 100 };
    const to = { left: 300, top: 150, width: 800, height: 400 };

    expect(flipTransform(from, to)).toEqual({ x: -200, y: -100, scaleX: 0.25, scaleY: 0.25 });
  });

  it('is the identity when the boxes match', () => {
    const box = { left: 10, top: 20, width: 30, height: 40 };

    expect(flipTransform(box, box)).toEqual({ x: 0, y: 0, scaleX: 1, scaleY: 1 });
  });

  it('scales width and height separately', () => {
    const from = { left: 0, top: 0, width: 100, height: 100 };
    const to = { left: 0, top: 0, width: 200, height: 400 };

    expect(flipTransform(from, to)).toMatchObject({ scaleX: 0.5, scaleY: 0.25 });
  });

  it.each([
    ['zero width', { left: 0, top: 0, width: 0, height: 10 }],
    ['zero height', { left: 0, top: 0, width: 10, height: 0 }],
  ])('does not scale a final box with %s', (_, to) => {
    expect(flipTransform({ left: 5, top: 5, width: 50, height: 50 }, to)).toMatchObject({ scaleX: 1, scaleY: 1 });
  });
});

describe('toCssTransform', () => {
  it('writes a translate and scale', () => {
    expect(toCssTransform({ x: -200, y: 10.5, scaleX: 0.25, scaleY: 2 })).toBe('translate(-200px, 10.5px) scale(0.25, 2)');
  });
});
