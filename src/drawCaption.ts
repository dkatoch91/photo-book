import type { Box } from './layout/calculateLayout';
import { CAPTION_LINE_HEIGHT } from './layout/captionPlacement';
import { wrapCaption } from './layout/wrapCaption';

export type PageCaption =
  | { status: 'loading' }
  | { status: 'done'; text: string }
  | { status: 'error' }
  | { status: 'none' };

const CAPTION_FONT_SIZE = 13;
const CAPTION_FONT = `${CAPTION_FONT_SIZE}px Georgia, 'Times New Roman', serif`;
const CAPTION_COLOR = '#4a3f33';
const SHIMMER_BASE = '#ebe4d6';
const SHIMMER_HIGHLIGHT = '#f9f6ef';
const SHIMMER_BAR_HEIGHT = 9;
const SHIMMER_BAR_WIDTHS = [0.85, 0.55];
const RETRY_ICON = '↻';
const RETRY_FONT = '16px system-ui, sans-serif';
const RETRY_COLOR = '#a0522d';

function lineTop(box: Box, lineIndex: number): number {
  return box.y + lineIndex * CAPTION_LINE_HEIGHT;
}

function drawText(context: CanvasRenderingContext2D, box: Box, maxLines: number, text: string): void {
  context.font = CAPTION_FONT;
  context.fillStyle = CAPTION_COLOR;
  context.textAlign = 'center';
  context.textBaseline = 'top';
  const lines = wrapCaption(text, box.width, maxLines, (line) => context.measureText(line).width);
  const textOffset = (CAPTION_LINE_HEIGHT - CAPTION_FONT_SIZE) / 2;
  lines.forEach((line, i) => context.fillText(line, box.x + box.width / 2, lineTop(box, i) + textOffset));
}

function drawShimmer(context: CanvasRenderingContext2D, box: Box, maxLines: number, phase: number): void {
  const sweepCenter = box.x - box.width / 2 + phase * box.width * 2;
  const shimmer = context.createLinearGradient(sweepCenter - box.width / 3, 0, sweepCenter + box.width / 3, 0);
  shimmer.addColorStop(0, SHIMMER_BASE);
  shimmer.addColorStop(0.5, SHIMMER_HIGHLIGHT);
  shimmer.addColorStop(1, SHIMMER_BASE);
  context.fillStyle = shimmer;

  for (let i = 0; i < maxLines; i++) {
    const isLastOfSeveral = maxLines > 1 && i === maxLines - 1;
    const width = box.width * SHIMMER_BAR_WIDTHS[isLastOfSeveral ? 1 : 0];
    const top = lineTop(box, i) + (CAPTION_LINE_HEIGHT - SHIMMER_BAR_HEIGHT) / 2;
    context.beginPath();
    context.roundRect(box.x + (box.width - width) / 2, top, width, SHIMMER_BAR_HEIGHT, SHIMMER_BAR_HEIGHT / 2);
    context.fill();
  }
}

function drawRetryIcon(context: CanvasRenderingContext2D, box: Box): void {
  context.font = RETRY_FONT;
  context.fillStyle = RETRY_COLOR;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(RETRY_ICON, box.x + box.width / 2, box.y + Math.min(box.height, CAPTION_LINE_HEIGHT) / 2);
}

export function drawCaption(
  context: CanvasRenderingContext2D,
  box: Box,
  maxLines: number,
  caption: PageCaption,
  shimmerPhase: number,
): void {
  if (maxLines < 1 || caption.status === 'none') {
    return;
  }
  if (caption.status === 'done') {
    drawText(context, box, maxLines, caption.text);
  } else if (caption.status === 'loading') {
    drawShimmer(context, box, maxLines, shimmerPhase);
  } else {
    drawRetryIcon(context, box);
  }
}
