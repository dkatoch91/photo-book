import type { Box } from './layout/calculateLayout';
import { CAPTION_LINE_HEIGHT } from './layout/captionPlacement';
import { wrapCaption } from './layout/wrapCaption';
import type { PaperInk } from './paperInk';

export type PageCaption =
  | { status: 'loading' }
  | { status: 'done'; text: string }
  | { status: 'error' }
  | { status: 'none' };

const CAPTION_FONT_SIZES = [
  { minWidth: 180, size: 13 },
  { minWidth: 120, size: 12 },
  { minWidth: 0, size: 11 },
];
const SHIMMER_BAR_HEIGHT = 9;
const SHIMMER_BAR_WIDTHS = [0.85, 0.55];
const RETRY_ICON = '↻';
const RETRY_FONT = '16px system-ui, sans-serif';
const PLATE_RADIUS = 4;

function captionFontSize(boxWidth: number): number {
  return (CAPTION_FONT_SIZES.find(({ minWidth }) => boxWidth >= minWidth) ?? CAPTION_FONT_SIZES[0]).size;
}

function lineTop(box: Box, lineIndex: number): number {
  return box.y + lineIndex * CAPTION_LINE_HEIGHT;
}

function drawText(context: CanvasRenderingContext2D, box: Box, maxLines: number, text: string, ink: PaperInk): void {
  const fontSize = captionFontSize(box.width);
  context.font = `${fontSize}px Georgia, 'Times New Roman', serif`;
  context.fillStyle = ink.caption;
  context.textAlign = 'center';
  context.textBaseline = 'top';
  const lines = wrapCaption(text, box.width, maxLines, (line) => context.measureText(line).width);
  const textOffset = (CAPTION_LINE_HEIGHT - fontSize) / 2;
  lines.forEach((line, i) => context.fillText(line, box.x + box.width / 2, lineTop(box, i) + textOffset));
}

function drawShimmer(
  context: CanvasRenderingContext2D,
  box: Box,
  maxLines: number,
  phase: number,
  ink: PaperInk,
): void {
  const sweepCenter = box.x - box.width / 2 + phase * box.width * 2;
  const shimmer = context.createLinearGradient(sweepCenter - box.width / 3, 0, sweepCenter + box.width / 3, 0);
  shimmer.addColorStop(0, ink.shimmerBase);
  shimmer.addColorStop(0.5, ink.shimmerHighlight);
  shimmer.addColorStop(1, ink.shimmerBase);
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

function drawRetryIcon(context: CanvasRenderingContext2D, box: Box, ink: PaperInk): void {
  context.font = RETRY_FONT;
  context.fillStyle = ink.retry;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(RETRY_ICON, box.x + box.width / 2, box.y + Math.min(box.height, CAPTION_LINE_HEIGHT) / 2);
}

function drawPlate(context: CanvasRenderingContext2D, box: Box, plate: string): void {
  context.fillStyle = plate;
  context.beginPath();
  context.roundRect(box.x, box.y, box.width, box.height, PLATE_RADIUS);
  context.fill();
}

export function drawCaption(
  context: CanvasRenderingContext2D,
  box: Box,
  maxLines: number,
  caption: PageCaption,
  shimmerPhase: number,
  ink: PaperInk,
): void {
  if (maxLines < 1 || caption.status === 'none') {
    return;
  }
  if (ink.plate) {
    drawPlate(context, box, ink.plate);
  }
  if (caption.status === 'done') {
    drawText(context, box, maxLines, caption.text, ink);
  } else if (caption.status === 'loading') {
    drawShimmer(context, box, maxLines, shimmerPhase, ink);
  } else {
    drawRetryIcon(context, box, ink);
  }
}
