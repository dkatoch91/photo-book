import { useImperativeHandle, useRef } from 'react';
import type { Ref } from 'react';
import type { Placement } from './layout/calculateLayout';
import type { BookPhoto } from './photos/bookPhotos';
import PageCanvas from './PageCanvas';
import type { FoldSide } from './PageCanvas';
import type { PageCaption } from './drawCaption';
import type { PageStyle } from './pageStyle';
import PageTurn from './PageTurn';
import { copyCanvas } from './canvasSnapshot';
import type { PageTurnState } from './PageTurn';
import { describePage } from './pageDescription';

export type BookPage = { pageIndex: number; placements: Placement<BookPhoto>[]; description: string };

type BookSpreadProps = {
  ref?: Ref<BookSpreadHandle>;
  turn: PageTurnState | null;
  onTurnEnd: () => void;
  pagesShown: 1 | 2;
  displayWidth: number | null;
  left: BookPage | null;
  right: BookPage | null;
  pageWidth: number;
  pageHeight: number;
  pageStyle: PageStyle;
  captions: Record<string, PageCaption>;
  onRetryCaption: (photoId: string) => void;
  onSelect: (pageIndex: number, index: number) => void;
  onReorder: (pageIndex: number, fromIndex: number, toIndex: number) => void;
  registerPhotoElement: (photoId: string, element: HTMLElement | null) => void;
};

export type BookSpreadHandle = { snapshotPages: () => HTMLCanvasElement[] };

function livePages(book: HTMLElement | null): HTMLCanvasElement[] {
  return [...(book?.querySelectorAll<HTMLCanvasElement>(':scope > div > canvas[role="img"]') ?? [])];
}

function BookSpread({
  ref,
  turn,
  onTurnEnd,
  pagesShown,
  displayWidth,
  left,
  right,
  pageWidth,
  pageHeight,
  pageStyle,
  captions,
  onRetryCaption,
  onSelect,
  onReorder,
  registerPhotoElement,
}: BookSpreadProps) {
  const bookRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({ snapshotPages: () => livePages(bookRef.current).map(copyCanvas) }), []);

  const renderPage = (page: BookPage | null, foldSide: FoldSide) => (
    <PageCanvas
      key={page ? `page-${page.pageIndex}` : `blank-${foldSide}`}
      placements={page?.placements ?? []}
      pageWidth={pageWidth}
      pageHeight={pageHeight}
      displayScale={displayWidth ? displayWidth / (pagesShown * pageWidth) : 1}
      foldSide={foldSide}
      pageStyle={pageStyle}
      description={page?.description ?? describePage(null)}
      captions={captions}
      onRetryCaption={onRetryCaption}
      onSelect={(index) => page && onSelect(page.pageIndex, index)}
      onReorder={(fromIndex, toIndex) => page && onReorder(page.pageIndex, fromIndex, toIndex)}
      registerPhotoElement={registerPhotoElement}
    />
  );

  return (
    <div
      ref={bookRef}
      className="book"
      style={{
        position: 'relative',
        display: 'flex',
        width: displayWidth ?? '100%',
        maxWidth: displayWidth ? undefined : pagesShown * pageWidth,
        marginInline: 'auto',
        borderRadius: 3,
        overflow: turn && pagesShown === 2 ? 'visible' : 'hidden',
      }}
    >
      {renderPage(left, pagesShown === 1 ? 'none' : 'right')}
      {pagesShown === 2 && renderPage(right, 'left')}
      {turn && (
        <PageTurn
          key={turn.id}
          turn={turn}
          pagesShown={pagesShown}
          pageWidth={pageWidth}
          pageHeight={pageHeight}
          pageStyle={pageStyle}
          getLivePages={() => livePages(bookRef.current)}
          onEnd={onTurnEnd}
        />
      )}
    </div>
  );
}

export default BookSpread;
