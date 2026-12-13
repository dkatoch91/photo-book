import { useEffect, useRef } from 'react';
import type { Placement } from './layout/calculateLayout';
import type { BookPhoto } from './photos/bookPhotos';
import PageCanvas from './PageCanvas';
import type { FoldSide } from './PageCanvas';
import type { PageCaption } from './drawCaption';
import type { PageStyle } from './pageStyle';
import { prefersReducedMotion } from './prefersReducedMotion';
import { describePage } from './pageDescription';

export type BookPage = { pageIndex: number; placements: Placement<BookPhoto>[]; description: string };

type BookSpreadProps = {
  spreadIndex: number;
  pagesShown: 1 | 2;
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

const SLIDE_DURATION_MS = 250;
const SLIDE_DISTANCE = 60;

function useSlideOnChange(spreadIndex: number) {
  const bookRef = useRef<HTMLDivElement>(null);
  const previousIndexRef = useRef(spreadIndex);

  useEffect(() => {
    const previousIndex = previousIndexRef.current;
    previousIndexRef.current = spreadIndex;
    const book = bookRef.current;
    if (!book || previousIndex === spreadIndex || prefersReducedMotion()) {
      return;
    }
    const startX = spreadIndex > previousIndex ? SLIDE_DISTANCE : -SLIDE_DISTANCE;
    book.animate(
      [
        { transform: `translateX(${startX}px)`, opacity: 0.3 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: SLIDE_DURATION_MS, easing: 'ease-out' },
    );
  }, [spreadIndex]);

  return bookRef;
}

function BookSpread({
  spreadIndex,
  pagesShown,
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
  const bookRef = useSlideOnChange(spreadIndex);

  const renderPage = (page: BookPage | null, foldSide: FoldSide) => (
    <PageCanvas
      key={page ? `page-${page.pageIndex}` : `blank-${foldSide}`}
      placements={page?.placements ?? []}
      pageWidth={pageWidth}
      pageHeight={pageHeight}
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
      style={{
        display: 'flex',
        width: '100%',
        maxWidth: pagesShown * pageWidth,
        marginInline: 'auto',
        borderRadius: 3,
        overflow: 'hidden',
        boxShadow: '0 12px 32px rgba(40, 30, 15, 0.28), 0 2px 6px rgba(40, 30, 15, 0.18)',
      }}
    >
      {renderPage(left, pagesShown === 1 ? 'none' : 'right')}
      {pagesShown === 2 && renderPage(right, 'left')}
    </div>
  );
}

export default BookSpread;
