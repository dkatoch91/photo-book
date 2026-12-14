import { describe, it, expect } from 'vitest';
import { drawCaption } from './drawCaption';
import type { PageCaption } from './drawCaption';
import { LIGHT_PAPER_INK } from './paperInk';
import type { PaperInk } from './paperInk';

type Paint = { kind: 'fill' | 'text'; style: string; text?: string };

function recordingContext(): { context: CanvasRenderingContext2D; paints: Paint[] } {
  const paints: Paint[] = [];
  const recorder = {
    font: '',
    fillStyle: '' as string | object,
    textAlign: 'start',
    textBaseline: 'alphabetic',
    measureText: (text: string) => ({ width: text.length * 6 }),
    fillText(text: string) {
      paints.push({ kind: 'text', style: String(recorder.fillStyle), text });
    },
    beginPath() {},
    roundRect() {},
    fill() {
      paints.push({ kind: 'fill', style: String(recorder.fillStyle) });
    },
    createLinearGradient: () => ({ addColorStop() {}, toString: () => 'gradient' }),
  };
  return { context: recorder as unknown as CanvasRenderingContext2D, paints };
}

const BOX = { x: 10, y: 200, width: 180, height: 48 };
const PLATED_INK: PaperInk = { ...LIGHT_PAPER_INK, plate: '#fdfbf6' };
const DONE: PageCaption = { status: 'done', text: 'Morning light over the harbour' };

describe('drawCaption', () => {
  it('draws no plate when the ink reads well on the paper', () => {
    const { context, paints } = recordingContext();

    drawCaption(context, BOX, 3, DONE, 0, LIGHT_PAPER_INK);

    expect(paints.filter(({ kind }) => kind === 'fill')).toEqual([]);
    expect(paints.some(({ kind }) => kind === 'text')).toBe(true);
  });

  it('paints the plate first, then the caption on top of it', () => {
    const { context, paints } = recordingContext();

    drawCaption(context, BOX, 3, DONE, 0, PLATED_INK);

    expect(paints[0]).toEqual({ kind: 'fill', style: '#fdfbf6' });
    expect(paints.slice(1).every(({ kind, style }) => kind === 'text' && style === PLATED_INK.caption)).toBe(true);
  });

  it.each<PageCaption>([{ status: 'loading' }, { status: 'error' }])(
    'puts the plate behind the $status state too',
    (caption) => {
      const { context, paints } = recordingContext();

      drawCaption(context, BOX, 3, caption, 0, PLATED_INK);

      expect(paints[0]).toEqual({ kind: 'fill', style: '#fdfbf6' });
    },
  );

  it('draws nothing, not even a plate, for a photo without a caption', () => {
    const { context, paints } = recordingContext();

    drawCaption(context, BOX, 3, { status: 'none' }, 0, PLATED_INK);

    expect(paints).toEqual([]);
  });
});
