import type { Box, Placement } from './layout/calculateLayout';
import { calculateCoverCrop } from './layout/calculateCoverCrop';
import type { BookPhoto } from './photos/bookPhotos';

export type PhotoPlacement = Placement<BookPhoto>;

const CORNER_RADIUS = 10;
const SKELETON_BASE = '#e6dfd2';
const SKELETON_HIGHLIGHT = '#f5f1e9';
const FAILED_FILL = '#eee7db';
const FAILED_BORDER = '#d6cab6';
const FAILED_INK = '#8a6a4a';
const RETRY_ICON = '↻';
const FAILED_MESSAGE = "Couldn't load this photo";
const MIN_HEIGHT_FOR_MESSAGE = 70;

export function cornerRadius(box: Box, rounded: boolean): number {
  return rounded ? Math.min(CORNER_RADIUS, box.width / 4, box.height / 4) : 0;
}

export function tracePhotoShape(context: CanvasRenderingContext2D, box: Box, radius: number): void {
  context.beginPath();
  context.roundRect(box.x, box.y, box.width, box.height, radius);
}

function drawImage(
  context: CanvasRenderingContext2D,
  placement: Extract<PhotoPlacement, { status: 'loaded' }>,
  radius: number,
): void {
  const { image, naturalWidth, naturalHeight, x, y, width, height } = placement;
  const crop = calculateCoverCrop(naturalWidth, naturalHeight, width, height);

  context.save();
  tracePhotoShape(context, placement, radius);
  context.clip();
  context.drawImage(image, crop.sx, crop.sy, crop.sWidth, crop.sHeight, x, y, width, height);
  context.restore();
}

function drawSkeleton(context: CanvasRenderingContext2D, box: Box, radius: number, shimmerPhase: number): void {
  const sweepStart = box.x - box.width + shimmerPhase * box.width * 3;
  const shimmer = context.createLinearGradient(sweepStart, box.y, sweepStart + box.width, box.y + box.height);
  shimmer.addColorStop(0, SKELETON_BASE);
  shimmer.addColorStop(0.5, SKELETON_HIGHLIGHT);
  shimmer.addColorStop(1, SKELETON_BASE);

  context.fillStyle = shimmer;
  tracePhotoShape(context, box, radius);
  context.fill();
}

function drawFailed(context: CanvasRenderingContext2D, box: Box, radius: number): void {
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const iconSize = Math.max(14, Math.min(32, box.height / 3, box.width / 3));
  const showMessage = box.height >= MIN_HEIGHT_FOR_MESSAGE;

  context.fillStyle = FAILED_FILL;
  tracePhotoShape(context, box, radius);
  context.fill();
  context.save();
  context.setLineDash([4, 4]);
  context.strokeStyle = FAILED_BORDER;
  context.lineWidth = 1;
  context.stroke();
  context.restore();

  context.fillStyle = FAILED_INK;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `${iconSize}px system-ui, sans-serif`;
  context.fillText(RETRY_ICON, centerX, showMessage ? centerY - iconSize / 3 : centerY);
  if (showMessage) {
    context.font = '12px system-ui, sans-serif';
    context.fillText(FAILED_MESSAGE, centerX, centerY + iconSize / 2 + 4, box.width - 8);
  }
}

export function drawPhoto(
  context: CanvasRenderingContext2D,
  placement: PhotoPlacement,
  radius: number,
  shimmerPhase: number,
): void {
  if (placement.status === 'loaded') {
    drawImage(context, placement, radius);
  } else if (placement.status === 'loading') {
    drawSkeleton(context, placement, radius, shimmerPhase);
  } else {
    drawFailed(context, placement, radius);
  }
}

export function strokeInside(
  context: CanvasRenderingContext2D,
  box: Box,
  radius: number,
  color: string,
  lineWidth: number,
): void {
  const inset = lineWidth / 2;
  const insetBox = { x: box.x + inset, y: box.y + inset, width: box.width - lineWidth, height: box.height - lineWidth };

  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  tracePhotoShape(context, insetBox, Math.max(0, radius - inset));
  context.stroke();
}
