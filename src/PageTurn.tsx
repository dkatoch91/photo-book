import { useEffect, useEffectEvent, useRef } from 'react';
import type { CSSProperties, RefObject } from 'react';
import { drawPaper } from './drawPaper';
import { paint } from './canvasSnapshot';
import type { PageStyle } from './pageStyle';

export type TurnDirection = 'next' | 'previous';
export type PageTurnState = { id: number; direction: TurnDirection; before: HTMLCanvasElement[] };

type PageTurnProps = {
  turn: PageTurnState;
  pagesShown: 1 | 2;
  pageWidth: number;
  pageHeight: number;
  pageStyle: PageStyle;
  getLivePages: () => HTMLCanvasElement[];
  onEnd: () => void;
};

const TURN_DURATION_MS = 700;
const BLANK_PAPER_SCALE = 2;

function paintBlankPaper(target: HTMLCanvasElement, pageWidth: number, pageHeight: number, style: PageStyle): void {
  target.width = pageWidth * BLANK_PAPER_SCALE;
  target.height = pageHeight * BLANK_PAPER_SCALE;
  const context = target.getContext('2d');
  if (context) {
    context.setTransform(BLANK_PAPER_SCALE, 0, 0, BLANK_PAPER_SCALE, 0, 0);
    drawPaper(context, pageWidth, pageHeight, style);
  }
}

function SnapshotCanvas({ source, style }: { source: HTMLCanvasElement | undefined; style?: CSSProperties }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvasRef.current && source) {
      paint(canvasRef.current, source);
    }
  }, [source]);
  return <canvas ref={canvasRef} aria-hidden="true" style={style} />;
}

function fade(element: RefObject<HTMLElement | null>, keyframes: Keyframe[]): Animation | undefined {
  return element.current?.animate(keyframes, { duration: TURN_DURATION_MS, easing: 'ease-in-out' });
}

function PageTurn({ turn, pagesShown, pageWidth, pageHeight, pageStyle, getLivePages, onEnd }: PageTurnProps) {
  const leafRef = useRef<HTMLDivElement>(null);
  const backCanvasRef = useRef<HTMLCanvasElement>(null);
  const frontShadeRef = useRef<HTMLDivElement>(null);
  const backShadeRef = useRef<HTMLDivElement>(null);
  const liftShadowRef = useRef<HTMLDivElement>(null);
  const landingShadowRef = useRef<HTMLDivElement>(null);

  const isSpread = pagesShown === 2;
  const isNext = turn.direction === 'next';
  const hinge = isNext ? 'left' : 'right';
  const outerEdge = isNext ? 'right' : 'left';
  const leaf = { left: isSpread && isNext ? '50%' : 0, width: isSpread ? '50%' : '100%' };
  const landing = { left: isNext ? 0 : '50%', width: '50%' };
  const frontPage = isSpread ? turn.before[isNext ? 1 : 0] : turn.before[0];
  const pageStillShowing = isSpread ? turn.before[isNext ? 0 : 1] : undefined;

  const startTurn = useEffectEvent((): Animation[] => {
    const back = backCanvasRef.current;
    const newPageOnBack = isSpread ? getLivePages()[isNext ? 0 : 1] : undefined;
    if (back && newPageOnBack) {
      paint(back, newPageOnBack);
    } else if (back) {
      paintBlankPaper(back, pageWidth, pageHeight, pageStyle);
    }

    const swing = leafRef.current?.animate(
      [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${isNext ? -180 : 180}deg)` }],
      { duration: TURN_DURATION_MS, easing: 'ease-in-out', fill: 'forwards' },
    );
    if (!swing) {
      onEnd();
      return [];
    }
    swing.finished.then(onEnd, () => {});

    const darkestAtNinetyDegrees = [{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }];
    return [
      swing,
      fade(frontShadeRef, darkestAtNinetyDegrees),
      fade(backShadeRef, darkestAtNinetyDegrees),
      fade(liftShadowRef, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }]),
      fade(landingShadowRef, [
        { opacity: 0 },
        { opacity: 0, offset: 0.45 },
        { opacity: 1, offset: 0.8 },
        { opacity: 0 },
      ]),
    ].filter((animation) => animation !== undefined);
  });

  useEffect(() => {
    const animations = startTurn();
    return () => animations.forEach((animation) => animation.cancel());
  }, []);

  return (
    <div className="turn-layer" aria-hidden="true">
      {pageStillShowing && (
        <SnapshotCanvas
          source={pageStillShowing}
          style={{ position: 'absolute', top: 0, height: '100%', ...landing }}
        />
      )}
      <div ref={liftShadowRef} className={`turn-cast from-${hinge}`} style={leaf} />
      {isSpread && <div ref={landingShadowRef} className={`turn-cast from-${outerEdge}`} style={landing} />}
      <div ref={leafRef} className="turn-leaf" style={{ ...leaf, transformOrigin: `${hinge} center` }}>
        <div className={`turn-face hinge-${hinge}`} style={{ background: pageStyle.background }}>
          <SnapshotCanvas source={frontPage} />
          <div ref={frontShadeRef} className="turn-shade" />
          <div className="turn-fold" />
        </div>
        <div className={`turn-face turn-face-back hinge-${outerEdge}`} style={{ background: pageStyle.background }}>
          <canvas ref={backCanvasRef} />
          <div ref={backShadeRef} className="turn-shade" />
          <div className="turn-fold" />
        </div>
      </div>
    </div>
  );
}

export default PageTurn;
