import { useEffect, useRef, useState } from 'react';
import type { Placement } from './layout/calculateLayout';
import { calculateCoverCrop } from './layout/calculateCoverCrop';

type PageCanvasProps = {
  placements: Placement[];
  pageWidth: number;
  pageHeight: number;
};

const PAGE_BACKGROUND = '#f3f3f3';
const PHOTO_BORDER_WIDTH = 2;
const LABEL_FONT = '24px system-ui, sans-serif';

function photoColor(id: string): string {
  return `hsl(${Number(id) * 47}, 60%, 60%)`;
}

function isDrawable(image: HTMLImageElement | undefined): image is HTMLImageElement {
  return image !== undefined && image.complete && image.naturalWidth > 0;
}

function drawFallback(context: CanvasRenderingContext2D, placement: Placement): void {
  const { id, x, y, width, height } = placement;

  context.fillStyle = photoColor(id);
  context.fillRect(x, y, width, height);

  context.fillStyle = 'white';
  context.font = LABEL_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(id, x + width / 2, y + height / 2);
}

function drawPhoto(
  context: CanvasRenderingContext2D,
  placement: Placement,
  image: HTMLImageElement,
): void {
  const { x, y, width, height } = placement;
  const crop = calculateCoverCrop(image.naturalWidth, image.naturalHeight, width, height);

  context.drawImage(image, crop.sx, crop.sy, crop.sWidth, crop.sHeight, x, y, width, height);
}

function drawBorder(context: CanvasRenderingContext2D, placement: Placement): void {
  const { x, y, width, height } = placement;
  const inset = PHOTO_BORDER_WIDTH / 2;

  context.strokeStyle = 'white';
  context.lineWidth = PHOTO_BORDER_WIDTH;
  context.strokeRect(x + inset, y + inset, width - PHOTO_BORDER_WIDTH, height - PHOTO_BORDER_WIDTH);
}

function drawPlacement(
  context: CanvasRenderingContext2D,
  placement: Placement,
  image: HTMLImageElement | undefined,
): void {
  if (isDrawable(image)) {
    drawPhoto(context, placement, image);
  } else {
    drawFallback(context, placement);
  }
  drawBorder(context, placement);
}

function loadImage(url: string, onSettled: () => void): HTMLImageElement {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = onSettled;
  image.onerror = onSettled;
  image.src = url;
  return image;
}

function PageCanvas({ placements, pageWidth, pageHeight }: PageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageCacheRef = useRef(new Map<string, HTMLImageElement>());
  const [settledImageCount, setSettledImageCount] = useState(0);

  useEffect(() => {
    const imageCache = imageCacheRef.current;
    const markSettled = () => setSettledImageCount((count) => count + 1);

    placements.forEach(({ url }) => {
      if (url && !imageCache.has(url)) {
        imageCache.set(url, loadImage(url, markSettled));
      }
    });
  }, [placements]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return;
    }

    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = pageWidth * pixelRatio;
    canvas.height = pageHeight * pixelRatio;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    context.clearRect(0, 0, pageWidth, pageHeight);
    context.fillStyle = PAGE_BACKGROUND;
    context.fillRect(0, 0, pageWidth, pageHeight);

    const imageCache = imageCacheRef.current;
    placements.forEach((placement) => {
      const image = placement.url ? imageCache.get(placement.url) : undefined;
      drawPlacement(context, placement, image);
    });
  }, [placements, pageWidth, pageHeight, settledImageCount]);

  return (
    <canvas
      ref={canvasRef}
      style={{ display: 'block', width: pageWidth, height: pageHeight, border: '2px solid #333' }}
    />
  );
}

export default PageCanvas;
