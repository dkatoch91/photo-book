import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent } from 'react';
import type { Box } from './layout/calculateLayout';
import { captionPlacement } from './layout/captionPlacement';
import { drawCaption } from './drawCaption';
import type { PageCaption } from './drawCaption';
import { findPhotoAtPoint } from './layout/findPhotoAtPoint';
import { cornerRadius, drawPhoto, strokeInside, tracePhotoShape } from './drawPhoto';
import type { PhotoPlacement } from './drawPhoto';
import { drawPaper } from './drawPaper';
import { paperInk } from './paperInk';
import type { PaperInk } from './paperInk';
import type { PageStyle } from './pageStyle';
import { prefersReducedMotion } from './prefersReducedMotion';
import { photoButtonLabel } from './pageDescription';
import { neighbourIndex } from './layout/reorder';

type LaidOutPhoto = PhotoPlacement & { captionBox: Box; maxLines: number };
type Point = { x: number; y: number };
type MoveStep = -1 | 1;
export type FoldSide = 'left' | 'right' | 'none';

type PageCanvasProps = {
  placements: PhotoPlacement[];
  pageWidth: number;
  pageHeight: number;
  displayScale: number;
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

const FOLD_SHADOW_WIDTH = 48;
const FOLD_SHADOW_COLOR = 'rgba(60, 45, 20, 0.22)';
const PHOTO_BORDER_WIDTH = 2;
const DROP_TARGET_COLOR = '#1e88e5';
const DROP_TARGET_WIDTH = 4;
const DRAGGED_PHOTO_OPACITY = 0.8;
const DRAG_THRESHOLD = 4;
const SHIMMER_PERIOD_MS = 1400;
const LOADING_CAPTION: PageCaption = { status: 'loading' };
const MOVE_STEP_BY_KEY: Record<string, MoveStep> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
const MOVE_SHORTCUTS: Record<MoveStep, string> = { [-1]: 'Alt+ArrowLeft Alt+ArrowUp', 1: 'Alt+ArrowRight Alt+ArrowDown' };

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

function drawEmptySlot(
  context: CanvasRenderingContext2D,
  placement: PhotoPlacement,
  radius: number,
  ink: PaperInk,
): void {
  context.fillStyle = ink.emptySlot;
  tracePhotoShape(context, placement, radius);
  context.fill();
}

function drawDraggedPhoto(
  context: CanvasRenderingContext2D,
  placement: PhotoPlacement,
  drag: DragState,
  rounded: boolean,
  shimmerPhase: number,
): void {
  const followingPointer = {
    ...placement,
    x: placement.x + drag.pointer.x - drag.start.x,
    y: placement.y + drag.pointer.y - drag.start.y,
  };
  const radius = cornerRadius(followingPointer, rounded);

  context.save();
  context.globalAlpha = DRAGGED_PHOTO_OPACITY;
  drawPhoto(context, followingPointer, radius, shimmerPhase);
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
  ink: PaperInk,
): void {
  const activeDrag = drag?.moved ? drag : null;

  placements.forEach((placement, index) => {
    const radius = cornerRadius(placement, roundedCorners);
    if (activeDrag?.fromIndex === index) {
      drawEmptySlot(context, placement, radius, ink);
      return;
    }
    drawPhoto(context, placement, radius, shimmerPhase);
    strokeInside(context, placement, radius, 'white', PHOTO_BORDER_WIDTH);
    if (activeDrag && isDropTarget(activeDrag, index)) {
      strokeInside(context, placement, radius, DROP_TARGET_COLOR, DROP_TARGET_WIDTH);
    }
  });

  placements.forEach(({ id, captionBox, maxLines }) =>
    drawCaption(context, captionBox, maxLines, captionOf(captions, id), shimmerPhase, ink),
  );

  const dragged = activeDrag ? placements[activeDrag.fromIndex] : undefined;
  if (activeDrag && dragged) {
    drawDraggedPhoto(context, dragged, activeDrag, roundedCorners, shimmerPhase);
  }
}

function drawFoldShadow(context: CanvasRenderingContext2D, width: number, height: number, foldSide: FoldSide): void {
  if (foldSide === 'none') {
    return;
  }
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

function moveStepFor(event: ReactKeyboardEvent): MoveStep | null {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return null;
  }
  return MOVE_STEP_BY_KEY[event.key] ?? null;
}

function MoveArrow({ step }: { step: MoveStep }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d={step === -1 ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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
  displayScale,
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
  const [hoveredCaptionIndex, setHoveredCaptionIndex] = useState<number | null>(null);
  const [focusedPhotoIndex, setFocusedPhotoIndex] = useState<number | null>(null);
  const [dismissedTooltipIndex, setDismissedTooltipIndex] = useState<number | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [hoveredPhotoIndex, setHoveredPhotoIndex] = useState<number | null>(null);
  const laidOut = useMemo(() => layOutWithCaptions(placements), [placements]);
  const captionHitBoxes = useMemo(
    () => laidOut.map(({ id, captionBox }) => ({ id, ...captionBox })),
    [laidOut],
  );
  const isAnythingLoading = laidOut.some(
    ({ id, status, maxLines }) =>
      status === 'loading' || (maxLines > 0 && captionOf(captions, id).status === 'loading'),
  );
  const shimmerPhase = useShimmerPhase(isAnythingLoading);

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
    const pointer = toPagePoint(event, pageWidth, pageHeight);
    if (!drag) {
      const captionIndex = findPhotoAtPoint(captionHitBoxes, pointer.x, pointer.y);
      if (captionIndex !== hoveredCaptionIndex) {
        setHoveredCaptionIndex(captionIndex);
        setDismissedTooltipIndex(null);
      }
      setHoveredPhotoIndex(findPhotoAtPoint(laidOut, pointer.x, pointer.y));
      return;
    }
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

  // Focus stays on the moved photo's control without help: React restores it after reordering the DOM.
  const movePhoto = (index: number, step: MoveStep) => {
    const target = neighbourIndex(index, step, laidOut.length);
    if (target !== null) {
      onReorder(index, target);
    }
  };

  const moveWithAltArrows = (index: number) => (event: ReactKeyboardEvent) => {
    const step = moveStepFor(event);
    if (step !== null) {
      event.preventDefault();
      event.stopPropagation();
      movePhoto(index, step);
    }
  };
  const isDragging = drag !== null;
  const wantedTooltipIndex = isDragging ? null : (hoveredCaptionIndex ?? focusedPhotoIndex);
  const tooltipIndex = wantedTooltipIndex === dismissedTooltipIndex ? null : wantedTooltipIndex;
  const tooltipPhoto = tooltipIndex === null ? undefined : laidOut[tooltipIndex];
  const tooltipCaption = tooltipPhoto && tooltipPhoto.maxLines > 0 ? captionOf(captions, tooltipPhoto.id) : null;

  useEffect(() => {
    if (tooltipIndex === null) {
      return;
    }
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDismissedTooltipIndex(tooltipIndex);
      }
    };
    window.addEventListener('keydown', dismissOnEscape);
    return () => window.removeEventListener('keydown', dismissOnEscape);
  }, [tooltipIndex]);

  const isOnTooltip = (target: EventTarget | null) =>
    target instanceof Node && (tooltipRef.current?.contains(target) ?? false);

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

    const scale = (window.devicePixelRatio || 1) * displayScale;
    canvas.width = Math.round(pageWidth * scale);
    canvas.height = Math.round(pageHeight * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }, [pageWidth, pageHeight, displayScale]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) {
      return;
    }

    context.clearRect(0, 0, pageWidth, pageHeight);
    drawPaper(context, pageWidth, pageHeight, pageStyle);
    drawPage(context, laidOut, captions, shimmerPhase, drag, pageStyle.roundedCorners, paperInk(pageStyle.background));
    drawFoldShadow(context, pageWidth, pageHeight, foldSide);
  }, [laidOut, captions, shimmerPhase, pageWidth, pageHeight, displayScale, foldSide, pageStyle, drag]);

  return (
    <div style={{ position: 'relative', flex: '1 1 0', minWidth: 0 }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={description}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={cancelDrag}
        onPointerLeave={(event) => {
          setHoveredPhotoIndex(null);
          if (!isOnTooltip(event.relatedTarget)) {
            setHoveredCaptionIndex(null);
          }
        }}
        style={{
          display: 'block',
          width: '100%',
          height: 'auto',
          aspectRatio: `${pageWidth} / ${pageHeight}`,
          cursor: drag?.moved ? 'grabbing' : 'pointer',
          touchAction: 'none',
        }}
      />
      {laidOut.map((photo, index) => {
        const caption = captionOf(captions, photo.id);
        const isHovered = !isDragging && hoveredPhotoIndex === index;
        const renderMoveButton = (step: MoveStep) => {
          const label = step === -1 ? 'Move earlier' : 'Move later';
          return (
            <button
              type="button"
              className="move-button"
              aria-label={label}
              title={label}
              aria-disabled={neighbourIndex(index, step, laidOut.length) === null}
              aria-keyshortcuts={MOVE_SHORTCUTS[step]}
              onClick={() => movePhoto(index, step)}
              onKeyDown={moveWithAltArrows(index)}
            >
              <MoveArrow step={step} />
            </button>
          );
        };
        return (
          <div
            key={photo.id}
            className={`photo-slot${isHovered ? ' is-hovered' : ''}`}
            style={boxPosition(photo, pageWidth, pageHeight)}
          >
            <button
              type="button"
              className="hit-target"
              ref={(element) => registerPhotoElement(photo.id, element)}
              aria-label={photoButtonLabel(
                index,
                laidOut.length,
                photo.status,
                caption.status === 'done' ? caption.text : null,
              )}
              aria-keyshortcuts={laidOut.length > 1 ? `${MOVE_SHORTCUTS[-1]} ${MOVE_SHORTCUTS[1]}` : undefined}
              onClick={() => onSelect(index)}
              onKeyDown={moveWithAltArrows(index)}
              onFocus={(event) => {
                setFocusedPhotoIndex(event.currentTarget.matches(':focus-visible') ? index : null);
                setDismissedTooltipIndex(null);
              }}
              onBlur={() => {
                setFocusedPhotoIndex(null);
                setDismissedTooltipIndex(null);
              }}
            />
            {laidOut.length > 1 && (
              <div className="move-controls">
                {renderMoveButton(-1)}
                {renderMoveButton(1)}
              </div>
            )}
          </div>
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
      {tooltipPhoto && tooltipCaption?.status === 'done' && (
        <div
          ref={tooltipRef}
          className="caption-tooltip"
          onClick={() => tooltipIndex !== null && onSelect(tooltipIndex)}
          onPointerLeave={(event) => {
            if (event.relatedTarget !== canvasRef.current) {
              setHoveredCaptionIndex(null);
            }
          }}
          aria-hidden="true"
          style={{
            left: `${(tooltipPhoto.captionBox.x / pageWidth) * 100}%`,
            top: `${(tooltipPhoto.captionBox.y / pageHeight) * 100}%`,
            width: `${(tooltipPhoto.captionBox.width / pageWidth) * 100}%`,
          }}
        >
          {tooltipCaption.text}
        </div>
      )}
    </div>
  );
}

export default PageCanvas;
