import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Placement } from './layout/calculateLayout';
import { LAYOUT_TEMPLATES } from './layout/templates/layoutTemplates';
import type { TemplateName } from './layout/templates/layoutTemplates';
import PageStylePanel from './PageStylePanel';
import TemplatePicker from './controls/TemplatePicker';
import RangeField from './controls/RangeField';
import Switch from './controls/Switch';
import PageNav from './controls/PageNav';
import { DEFAULT_PAGE_STYLE } from './pageStyle';
import { neighbourIndex, reorder } from './layout/reorder';
import { paginate } from './layout/paginate';
import { centerContent } from './layout/centerContent';
import { useBookSize } from './useBookSize';
import { countSpreads, getSpread, spreadIndexOfPage, spreadLabel } from './layout/getSpread';
import { useMediaQuery } from './useMediaQuery';
import { useTheme } from './theme/useTheme';
import { describePage } from './pageDescription';
import { bookStatusMessage, liveRegionText, movedMessage } from './announcements';
import type { MoveAnnouncement } from './announcements';
import BookSpread from './BookSpread';
import type { BookPage, BookSpreadHandle } from './BookSpread';
import type { PageTurnState, TurnDirection } from './PageTurn';
import { prefersReducedMotion } from './prefersReducedMotion';
import PhotoOverlay from './PhotoOverlay';
import type { PageCaption } from './drawCaption';
import { useCaptions } from './captions/useCaptions';
import type { CaptionEntry } from './captions/useCaptions';
import { useCaptionEdits } from './captions/useCaptionEdits';
import { DEFAULT_TONE } from './captions/tones';
import { CAPTIONS_UNAVAILABLE } from './api/fetchCaption';
import { usePexelsPhotos } from './photos/usePexelsPhotos';
import { adjacentLoadedIndex, arrangeByIds } from './photos/bookPhotos';
import type { BookPhoto, PhotoStatus } from './photos/bookPhotos';

const PAGE_WIDTH = 400;
const PAGE_HEIGHT = 520;
const INITIAL_PER_PAGE = 4;
const MAX_PER_PAGE = 12;
const MAX_COLUMNS = 6;
const MAX_GAP = 60;
const GAP_STEP = 2;
const NARROW_SCREEN = '(max-width: 720px)';
const STACKED_LAYOUT = '(max-width: 799px)';
const TEMPLATES_WITH_COLUMNS: readonly TemplateName[] = ['grid'];

type LayoutResult =
  | { placements: Placement<BookPhoto>[]; error: null }
  | { placements: []; error: string };

function tryLayout(template: TemplateName, photos: BookPhoto[], columns: number, gap: number): LayoutResult {
  try {
    return {
      placements: LAYOUT_TEMPLATES[template](photos, PAGE_WIDTH, PAGE_HEIGHT, { columns, gap }),
      error: null,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { placements: [], error: message };
  }
}

function toPageCaption(
  photoStatus: PhotoStatus,
  edited: string | undefined,
  entry: CaptionEntry | undefined,
): PageCaption {
  if (photoStatus === 'failed') {
    return { status: 'none' };
  }
  if (edited !== undefined) {
    return { status: 'done', text: edited };
  }
  if (entry?.status === 'done') {
    return { status: 'done', text: entry.text };
  }
  return entry?.status === 'error' ? { status: 'error' } : { status: 'loading' };
}

function App() {
  const { photos: bookPhotos, retryPhoto } = usePexelsPhotos();
  const { theme, toggleTheme } = useTheme();
  const [perPage, setPerPage] = useState(INITIAL_PER_PAGE);
  const [columns, setColumns] = useState(2);
  const [gap, setGap] = useState(10);
  const [template, setTemplate] = useState<TemplateName>('grid');
  const [pageStyle, setPageStyle] = useState(DEFAULT_PAGE_STYLE);
  const [photoOrder, setPhotoOrder] = useState<string[] | null>(null);
  const [firstPageIndex, setFirstPageIndex] = useState(0);
  const pagesPerSpread = useMediaQuery(NARROW_SCREEN) ? 1 : 2;
  const { stageRef, size: bookSize } = useBookSize(
    (pagesPerSpread * PAGE_WIDTH) / PAGE_HEIGHT,
    useMediaQuery(STACKED_LAYOUT),
  );
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [turn, setTurn] = useState<PageTurnState | null>(null);
  const [lastMove, setLastMove] = useState<MoveAnnouncement | null>(null);
  const turnCountRef = useRef(0);
  const bookSpreadRef = useRef<BookSpreadHandle>(null);
  const photoElementsRef = useRef(new Map<string, HTMLElement>());
  const registerPhotoElement = useCallback((photoId: string, element: HTMLElement | null) => {
    if (element) {
      photoElementsRef.current.set(photoId, element);
    } else {
      photoElementsRef.current.delete(photoId);
    }
  }, []);
  const photoRectOf = (photoId: string) => photoElementsRef.current.get(photoId)?.getBoundingClientRect() ?? null;
  const { entries, ensureCaptions, loadCaption } = useCaptions();
  const { edits, saveEdit, discardEdit } = useCaptionEdits();

  const allPhotos = photoOrder ? arrangeByIds(bookPhotos, photoOrder) : bookPhotos;
  const selectedIndex = allPhotos.findIndex((photo) => photo.id === selectedPhotoId);
  const selectedPhoto = selectedIndex >= 0 ? allPhotos[selectedIndex] : null;
  const pages = paginate(allPhotos, perPage);
  const spreadCount = countSpreads(pages.length, pagesPerSpread);
  const currentSpread = Math.min(spreadIndexOfPage(firstPageIndex, pagesPerSpread), Math.max(0, spreadCount - 1));
  const spread = getSpread(pages, currentSpread, pagesPerSpread);
  const canGoBack = currentSpread > 0;
  const canGoForward = currentSpread < spreadCount - 1;
  const turnPage = (direction: TurnDirection) => {
    const target = currentSpread + (direction === 'next' ? 1 : -1);
    if (turn || target < 0 || target >= spreadCount) {
      return;
    }
    const before = prefersReducedMotion() ? [] : (bookSpreadRef.current?.snapshotPages() ?? []);
    if (before.length > 0) {
      turnCountRef.current += 1;
      setTurn({ id: turnCountRef.current, direction, before });
    }
    setFirstPageIndex(target * pagesPerSpread);
  };

  const layOutPage = (pageIndex: number, photos: BookPhoto[]) => {
    const layout = tryLayout(template, photos, columns, gap);
    return {
      pageIndex,
      description: describePage({ pageNumber: pageIndex + 1, pageCount: pages.length, photoCount: photos.length, template }),
      ...layout,
      placements: centerContent(layout.placements, PAGE_WIDTH, PAGE_HEIGHT),
    };
  };
  const layouts = spread
    ? [
        layOutPage(spread.leftPageIndex, spread.left),
        ...(spread.rightPageIndex === null ? [] : [layOutPage(spread.rightPageIndex, spread.right)]),
      ]
    : [];
  const error = layouts.find((layout) => layout.error)?.error ?? null;
  const [left = null, right = null]: (BookPage | null)[] = layouts;

  const visiblePhotos = layouts.flatMap((layout) => layout.placements);
  const visiblePhotoKey = visiblePhotos
    .filter((photo) => photo.status === 'loaded')
    .map((photo) => photo.id)
    .join(',');
  const pageCaptions = Object.fromEntries(
    visiblePhotos.map(({ id, status }) => [id, toPageCaption(status, edits[id], entries[id])]),
  );
  const toneOf = (photoId: string) => entries[photoId]?.tone ?? DEFAULT_TONE;
  const retryCaption = (photoId: string) => loadCaption(photoId, toneOf(photoId), false);
  const unavailableCaptionIds = visiblePhotos
    .map(({ id }) => id)
    .filter((id) => {
      const entry = entries[id];
      return entry?.status === 'error' && entry.unavailable && edits[id] === undefined;
    });
  const retryUnavailableCaptions = () => unavailableCaptionIds.forEach(retryCaption);
  const bookStatus = bookStatusMessage({
    photos: visiblePhotos.map(({ status }) => status),
    captions: visiblePhotos.map(({ id }) => pageCaptions[id].status),
    captionsUnavailable: unavailableCaptionIds.length > 0,
  });

  useEffect(() => {
    if (visiblePhotoKey) {
      ensureCaptions(visiblePhotoKey.split(','));
    }
  }, [visiblePhotoKey, ensureCaptions]);

  const globalIndex = (pageIndex: number, index: number) => pageIndex * perPage + index;
  const selectPhoto = (pageIndex: number, index: number) => {
    if (turn) {
      return;
    }
    const photo = allPhotos[globalIndex(pageIndex, index)];
    if (photo?.status === 'loaded') {
      setSelectedPhotoId(photo.id);
    } else if (photo?.status === 'failed') {
      retryPhoto(photo.id);
    }
  };
  const swapPhotos = (pageIndex: number, fromIndex: number, toIndex: number) => {
    if (turn) {
      return;
    }
    setPhotoOrder(
      reorder(
        allPhotos.map(({ id }) => id),
        globalIndex(pageIndex, fromIndex),
        globalIndex(pageIndex, toIndex),
      ),
    );
    const message = movedMessage(toIndex, pages[pageIndex]?.length ?? 0);
    setLastMove((previous) => ({ message, status: bookStatus, count: (previous?.count ?? 0) + 1 }));
  };

  const showPhotoAt = (index: number) => {
    const photo = allPhotos[index];
    if (photo) {
      setSelectedPhotoId(photo.id);
      setFirstPageIndex(Math.floor(index / perPage));
    }
  };
  const selectedPageIndex = Math.floor(selectedIndex / perPage);
  const selectedPosition = selectedPhoto
    ? { index: selectedIndex % perPage, count: pages[selectedPageIndex]?.length ?? 0 }
    : null;
  const moveSelectedPhoto = (step: -1 | 1) => {
    const target = selectedPosition && neighbourIndex(selectedPosition.index, step, selectedPosition.count);
    if (selectedPosition && target !== null) {
      swapPhotos(selectedPageIndex, selectedPosition.index, target);
    }
  };
  const previousPhotoIndex = adjacentLoadedIndex(allPhotos, selectedIndex, -1);
  const nextPhotoIndex = adjacentLoadedIndex(allPhotos, selectedIndex, 1);
  const closeOverlay = () => {
    setSelectedPhotoId(null);
    if (selectedPhotoId) {
      photoElementsRef.current.get(selectedPhotoId)?.focus({ preventScroll: true });
    }
  };

  const turnPageWithArrows = useEffectEvent((event: KeyboardEvent) => {
    const isAdjustingControl = event.target instanceof HTMLElement && event.target.matches('input, select, textarea');
    if (isAdjustingControl || event.altKey || event.defaultPrevented) {
      return;
    }
    if (event.key === 'ArrowLeft') {
      turnPage('previous');
    } else if (event.key === 'ArrowRight') {
      turnPage('next');
    }
  });

  useEffect(() => {
    if (selectedPhotoId) {
      return;
    }
    const listener = (event: KeyboardEvent) => turnPageWithArrows(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [selectedPhotoId]);

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Book settings">
        <h1 className="app-title">
          <svg className="logo-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect width="24" height="24" rx="7" fill="currentColor" />
            <path
              d="M12 7.5c-1.6-1.2-3.6-1.6-5.5-1.5v10.5c1.9-.1 3.9.3 5.5 1.5 1.6-1.2 3.6-1.6 5.5-1.5V6c-1.9-.1-3.9.3-5.5 1.5zm0 0v10.5"
              fill="none"
              stroke="var(--color-on-accent)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
          Photo Book
        </h1>

        <fieldset className="control-group">
          <legend className="control-group-title">Layout</legend>
          <TemplatePicker value={template} onChange={setTemplate} />
          <RangeField label="Photos per page" value={perPage} min={1} max={MAX_PER_PAGE} onChange={setPerPage} />
          {TEMPLATES_WITH_COLUMNS.includes(template) && (
            <RangeField label="Columns" value={columns} min={1} max={MAX_COLUMNS} onChange={setColumns} />
          )}
          <RangeField label="Gap" value={gap} min={0} max={MAX_GAP} step={GAP_STEP} unit="px" onChange={setGap} />
        </fieldset>

        <PageStylePanel style={pageStyle} showDarkPapers={theme === 'dark'} onChange={setPageStyle} />

        <fieldset className="control-group">
          <legend className="control-group-title">Appearance</legend>
          <Switch label="Dark theme" checked={theme === 'dark'} onChange={toggleTheme} />
        </fieldset>

        <footer className="app-footer">Photos from Pexels</footer>
      </aside>

      <main className="book-area">
        {error && (
          <p role="alert" className="notice notice-error">
            {error}
          </p>
        )}
        {unavailableCaptionIds.length > 0 && (
          <p className="notice">
            {CAPTIONS_UNAVAILABLE}.
            <button onClick={retryUnavailableCaptions}>Try again</button>
          </p>
        )}

        <p id="book-announcer" className="visually-hidden" role="status">
          {liveRegionText(bookStatus, lastMove)}
        </p>

        <div className="book-stage" ref={stageRef}>
          <BookSpread
            ref={bookSpreadRef}
            turn={turn}
            onTurnEnd={() => setTurn(null)}
            pagesShown={pagesPerSpread}
            displayWidth={bookSize?.width ?? null}
            left={left}
            right={right}
            pageWidth={PAGE_WIDTH}
            pageHeight={PAGE_HEIGHT}
            pageStyle={pageStyle}
            captions={pageCaptions}
            onRetryCaption={retryCaption}
            onSelect={selectPhoto}
            onReorder={swapPhotos}
            registerPhotoElement={registerPhotoElement}
          />
        </div>

        <PageNav
          label={spread ? spreadLabel(spread, pages.length) : ''}
          onPrevious={canGoBack ? () => turnPage('previous') : null}
          onNext={canGoForward ? () => turnPage('next') : null}
        />
      </main>

      {selectedPhoto && (
        <PhotoOverlay
          photo={selectedPhoto}
          position={selectedPosition}
          onMove={moveSelectedPhoto}
          caption={entries[selectedPhoto.id]}
          editedCaption={edits[selectedPhoto.id]}
          onSaveEdit={(text) => saveEdit(selectedPhoto.id, text)}
          onChangeTone={(tone) => loadCaption(selectedPhoto.id, tone, false)}
          onRegenerate={() => {
            discardEdit(selectedPhoto.id);
            loadCaption(selectedPhoto.id, toneOf(selectedPhoto.id), true);
          }}
          getOriginRect={() => photoRectOf(selectedPhoto.id)}
          onPrevious={previousPhotoIndex === null ? null : () => showPhotoAt(previousPhotoIndex)}
          onNext={nextPhotoIndex === null ? null : () => showPhotoAt(nextPhotoIndex)}
          onClose={closeOverlay}
        />
      )}
    </div>
  );
}

export default App;
