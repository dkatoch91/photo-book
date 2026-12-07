import { useEffect, useRef } from 'react';
import type { Placement } from './layout/calculateLayout';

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

function drawPlacement(context: CanvasRenderingContext2D, placement: Placement): void {
  const { id, x, y, width, height } = placement;

  context.fillStyle = photoColor(id);
  context.fillRect(x, y, width, height);

  const inset = PHOTO_BORDER_WIDTH / 2;
  context.strokeStyle = 'white';
  context.lineWidth = PHOTO_BORDER_WIDTH;
  context.strokeRect(x + inset, y + inset, width - PHOTO_BORDER_WIDTH, height - PHOTO_BORDER_WIDTH);

  context.fillStyle = 'white';
  context.font = LABEL_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(id, x + width / 2, y + height / 2);
}

function PageCanvas({ placements, pageWidth, pageHeight }: PageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    placements.forEach((placement) => drawPlacement(context, placement));
  }, [placements, pageWidth, pageHeight]);

  return (
    <canvas
      ref={canvasRef}
      style={{ display: 'block', width: pageWidth, height: pageHeight, border: '2px solid #333' }}
    />
  );
}

export default PageCanvas;
