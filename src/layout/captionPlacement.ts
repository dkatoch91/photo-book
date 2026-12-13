import type { Box } from './calculateLayout';

export const CAPTION_LINE_HEIGHT = 16;
export const MAX_CAPTION_LINES = 3;
export const CAPTION_SIDE_PADDING = 4;
const CAPTION_TOP_PADDING = 6;
const CAPTION_BOTTOM_PADDING = 4;
export const CAPTION_STRIP_HEIGHT =
  CAPTION_TOP_PADDING + MAX_CAPTION_LINES * CAPTION_LINE_HEIGHT + CAPTION_BOTTOM_PADDING;
const MAX_STRIP_SHARE_OF_CELL = 0.35;

export type CaptionPlacement = { photo: Box; caption: Box; maxLines: number };

export function captionPlacement({ x, y, width, height }: Box): CaptionPlacement {
  const stripHeight = Math.min(CAPTION_STRIP_HEIGHT, Math.floor(height * MAX_STRIP_SHARE_OF_CELL));
  const stripTop = y + height - stripHeight;
  const captionHeight = Math.max(0, stripHeight - CAPTION_TOP_PADDING - CAPTION_BOTTOM_PADDING);

  return {
    photo: { x, y, width, height: height - stripHeight },
    caption: {
      x: x + CAPTION_SIDE_PADDING,
      y: stripTop + Math.min(CAPTION_TOP_PADDING, stripHeight),
      width: Math.max(0, width - 2 * CAPTION_SIDE_PADDING),
      height: captionHeight,
    },
    maxLines: Math.min(MAX_CAPTION_LINES, Math.floor(captionHeight / CAPTION_LINE_HEIGHT)),
  };
}
