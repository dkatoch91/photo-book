import { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent, PointerEvent } from 'react';
import type { Box, Placement } from './layout/calculateLayout';
import { captionPlacement } from './layout/captionPlacement';
import { drawCaption } from './drawCaption';
import type { PageCaption } from './drawCaption';
import { calculateCoverCrop } from './layout/calculateCoverCrop';
import { findPhotoAtPoint } from './layout/findPhotoAtPoint';
import type { PexelsPhoto } from './photos/usePexelsPhotos';
import { drawPaper } from './drawPaper';
import type { PageStyle } from './pageStyle';
import { prefersReducedMotion } from './prefersReducedMotion';
import { photoButtonLabel } from './pageDescription';

type PhotoPlacement = Placement<PexelsPhoto>;
type LaidOutPhoto = PhotoPlacement & { captionBox: Box; maxLines: number };
type Point = { x: number; y: number };
export type FoldSide = 'left' | 'right';

type PageCanvasProps = {
  placements: PhotoPlacement[];
  pageWidth: number;
  pageHeight: number;
  foldSide: FoldSide;
  pageStyle: PageStyle;
  description: string;
  captions: Record<string, PageCaption>;
  onRetryCaption: (photoId: string) => void;
  onSelect: (index: number) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  registerPhotoElement: (photoId: string, element: HTMLElement | null) => void;
};

type DragState = {
  fromIndex: number;
  start: Point;
  pointer: Point;
  moved: boolean;
  overIndex: number | null;
};

const EMPTY_SLOT_COLOR = '#e4ded2';
const FOLD_SHADOW_WIDTH = 48;
const FOLD_SHADOW_COLOR = 'rgba(60, 45, 20, 0.22)';
const PHOTO_BORDER_WIDTH = 2;
const CORNER_RADIUS = 10;
const DROP_TARGET_COLOR = '#1e88e5';
const DROP_TARGET_WIDTH = 4;
const DRAGGED_PHOTO_OPACITY = 0.8;
const DRAG_THRESHOLD = 4;
const SHIMMER_PERIOD_MS = 1400;
const LOADING_CAPTION: PageCaption = { status: 'loading' };

function layOutWithCaptions(placements: PhotoPlacement[]): LaidOutPhoto[] {
  return placements.map((cell) => {
    const { photo, caption, maxLines } = captionPlacement(cell);
    return { ...cell, ...photo, captionBox: caption, maxLines };
  });
}

function captionOf(captions: Record<string, PageCaption>, photoId: string): PageCaption {
  return captions[photoId] ?? LOADING_CAPTION;
}

function useShimmerPhase(active: boolean): number {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!active || prefersReducedMotion()) {
      return;
    }
    let frame = requestAnimationFrame(function tick(time) {
      setPhase((time % SHIMMER_PERIOD_MS) / SHIMMER_PERIOD_MS);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);

  return phase;
}

function cornerRadius(box: Box, rounded: boolean): number {
  return rounded ? Math.min(CORNER_RADIUS, box.width / 4, box.height / 4) : 0;
}

function tracePhotoShape(context: CanvasRenderingContext2D, box: Box, radius: number): void {
  context.beginPath();
  context.roundRect(box.x, box.y, box.width, box.height, radius);
}

function drawPhoto(context: CanvasRenderingContext2D, placement: PhotoPlacement, radius: number): void {
  const { image, naturalWidth, naturalHeight, x, y, width, height } = placement;
  const crop = calculateCoverCrop(naturalWidth, naturalHeight, width, height);

  context.save();
  tracePhotoShape(context, placement, radius);
  context.clip();
  context.drawImage(image, crop.sx, crop.sy, crop.sWidth, crop.sHeight, x, y, width, height);
  context.restore();
}

function strokeInside(
  context: CanvasRenderingContext2D,
  placement: PhotoPlacement,
  radius: number,
  color: string,
  lineWidth: number,
): void {
  const { x, y, width, height } = placement;
  const inset = lineWidth / 2;
  const insetBox = { x: x + inset, y: y + inset, width: width - lineWidth, height: height - lineWidth };

  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  tracePhotoShape(context, insetBox, Math.max(0, radius - inset));
  context.stroke();
}

function drawEmptySlot(context: CanvasRenderingContext2D, placement: PhotoPlacement, radius: number): void {
  context.fillStyle = EMPTY_SLOT_COLOR;
  tracePhotoShape(context, placement, radius);
  context.fill();
}

function drawDraggedPhoto(
  context: CanvasRenderingContext2D,
  placement: PhotoPlacement,
  drag: DragState,
  rounded: boolean,
): void {
  const followingPointer = {
    ...placement,
    x: placement.x + drag.pointer.x - drag.start.x,
    y: placement.y + drag.pointer.y - drag.start.y,
  };
  const radius = cornerRadius(followingPointer, rounded);

  context.save();
  context.globalAlpha = DRAGGED_PHOTO_OPACITY;
  drawPhoto(context, followingPointer, radius);
  strokeInside(context, followingPointer, radius, 'white', PHOTO_BORDER_WIDTH);
  context.restore();
}

function isDropTarget(drag: DragState, index: number): boolean {
  return drag.overIndex === index && index !== drag.fromIndex;
}

function drawPage(
  context: CanvasRenderingContext2D,
  placements: LaidOutPhoto[],
  captions: Record<string, PageCaption>,
  shimmerPhase: number,
  drag: DragState | null,
  roundedCorners: boolean,
): void {
  const activeDrag = drag?.moved ? drag : null;

  placements.forEach((placement, index) => {
    const radius = cornerRadius(placement, roundedCorners);
    if (activeDrag?.fromIndex === index) {
      drawEmptySlot(context, placement, radius);
      return;
    }
    drawPhoto(context, placement, radius);
    strokeInside(context, placement, radius, 'white', PHOTO_BORDER_WIDTH);
    if (activeDrag && isDropTarget(activeDrag, index)) {
      strokeInside(context, placement, radius, DROP_TARGET_COLOR, DROP_TARGET_WIDTH);
    }
  });

  placements.forEach(({ id, captionBox, maxLines }) =>
    drawCaption(context, captionBox, maxLines, captionOf(captions, id), shimmerPhase),
  );

  const dragged = activeDrag ? placements[activeDrag.fromIndex] : undefined;
  if (activeDrag && dragged) {
    drawDraggedPhoto(context, dragged, activeDrag, roundedCorners);
  }
}

function drawFoldShadow(context: CanvasRenderingContext2D, width: number, height: number, foldSide: FoldSide): void {
  const foldX = foldSide === 'right' ? width : 0;
  const shadowEndX = foldSide === 'right' ? width - FOLD_SHADOW_WIDTH : FOLD_SHADOW_WIDTH;
  const shadow = context.createLinearGradient(foldX, 0, shadowEndX, 0);
  shadow.addColorStop(0, FOLD_SHADOW_COLOR);
  shadow.addColorStop(1, 'rgba(60, 45, 20, 0)');
  context.fillStyle = shadow;
  context.fillRect(Math.min(foldX, shadowEndX), 0, FOLD_SHADOW_WIDTH, height);
}

function toPagePoint(event: MouseEvent<HTMLCanvasElement>, pageWidth: number, pageHeight: number): Point {
  const canvas = event.currentTarget;
  const rect = canvas.getBoundingClientRect();
  const contentLeft = rect.left + canvas.clientLeft;
  const contentTop = rect.top + canvas.clientTop;

  return {
    x: ((event.clientX - contentLeft) * pageWidth) / canvas.clientWidth,
    y: ((event.clientY - contentTop) * pageHeight) / canvas.clientHeight,
  };
}

function percentOf(value: number, total: number): string {
  return `${(value / total) * 100}%`;
}

function boxPosition(box: Box, pageWidth: number, pageHeight: number) {
  return {
    position: 'absolute',
    left: percentOf(box.x, pageWidth),
    top: percentOf(box.y, pageHeight),
    width: percentOf(box.width, pageWidth),
    height: percentOf(box.height, pageHeight),
    pointerEvents: 'none',
  } as const;
}

function movedPastThreshold(start: Point, pointer: Point): boolean {
  return Math.hypot(pointer.x - start.x, pointer.y - start.y) > DRAG_THRESHOLD;
}

function PageCanvas({
  placements,
  pageWidth,
  pageHeight,
  foldSide,
  pageStyle,
  description,
  captions,
  onRetryCaption,
  onSelect,
  onReorder,
  registerPhotoElement,
}: PageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const laidOut = useMemo(() => layOutWithCaptions(placements), [placements]);
  const captionHitBoxes = useMemo(
    () => laidOut.map(({ id, captionBox }) => ({ id, ...captionBox })),
    [laidOut],
  );
  const isAnyCaptionLoading = laidOut.some(
    ({ id, maxLines }) => maxLines > 0 && captionOf(captions, id).status === 'loading',
  );
  const shimmerPhase = useShimmerPhase(isAnyCaptionLoading);

  const retryCaptionAt = (point: Point) => {
    const index = findPhotoAtPoint(captionHitBoxes, point.x, point.y);
    const photoId = index === null ? undefined : laidOut[index].id;
    if (photoId && captionOf(captions, photoId).status === 'error') {
      onRetryCaption(photoId);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) {
      return;
    }
    const point = toPagePoint(event, pageWidth, pageHeight);
    const fromIndex = findPhotoAtPoint(laidOut, point.x, point.y);
    if (fromIndex === null) {
      retryCaptionAt(point);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ fromIndex, start: point, pointer: point, moved: false, overIndex: fromIndex });
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drag) {
      return;
    }
    const pointer = toPagePoint(event, pageWidth, pageHeight);
    setDrag({
      ...drag,
      pointer,
      moved: drag.moved || movedPastThreshold(drag.start, pointer),
      overIndex: findPhotoAtPoint(laidOut, pointer.x, pointer.y),
    });
  };

  const handlePointerUp = () => {
    if (!drag) {
      return;
    }
    if (!drag.moved) {
      onSelect(drag.fromIndex);
    } else if (drag.overIndex !== null && drag.overIndex !== drag.fromIndex) {
      onReorder(drag.fromIndex, drag.overIndex);
    }
    setDrag(null);
  };

  const cancelDrag = () => setDrag(null);
  const isDragging = drag !== null;

  useEffect(() => {
    if (!isDragging) {
      return;
    }
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrag(null);
      }
    };
    window.addEventListener('keydown', cancelOnEscape);
    return () => window.removeEventListener('keydown', cancelOnEscape);
  }, [isDragging]);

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
  }, [pageWidth, pageHeight]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) {
      return;
    }

    context.clearRect(0, 0, pageWidth, pageHeight);
    drawPaper(context, pageWidth, pageHeight, pageStyle);
    drawPage(context, laidOut, captions, shimmerPhase, drag, pageStyle.roundedCorners);
    drawFoldShadow(context, pageWidth, pageHeight, foldSide);
  }, [laidOut, captions, shimmerPhase, pageWidth, pageHeight, foldSide, pageStyle, drag]);

  return (
    <div style={{ position: 'relative' }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={description}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={cancelDrag}
        style={{
          display: 'block',
          width: pageWidth,
          height: pageHeight,
          cursor: drag?.moved ? 'grabbing' : 'pointer',
          touchAction: 'none',
        }}
      />
      {laidOut.map((photo, index) => {
        const caption = captionOf(captions, photo.id);
        return (
          <button
            key={photo.id}
            type="button"
            className="hit-target"
            ref={(element) => registerPhotoElement(photo.id, element)}
            aria-label={photoButtonLabel(index, laidOut.length, caption.status === 'done' ? caption.text : null)}
            onClick={() => onSelect(index)}
            style={boxPosition(photo, pageWidth, pageHeight)}
          />
        );
      })}
      {laidOut
        .filter(({ id, maxLines }) => maxLines > 0 && captionOf(captions, id).status === 'error')
        .map(({ id, captionBox }) => (
          <button
            key={`retry-${id}`}
            type="button"
            className="hit-target"
            aria-label="Retry caption"
            onClick={() => onRetryCaption(id)}
            style={boxPosition(captionBox, pageWidth, pageHeight)}
          />
        ))}
    </div>
  );
}

export default PageCanvas;
