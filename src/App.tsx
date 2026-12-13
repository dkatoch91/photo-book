import { useCallback, useEffect, useRef, useState } from 'react';
import type { Placement } from './layout/calculateLayout';
import { LAYOUT_TEMPLATES, TEMPLATE_NAMES, isTemplateName } from './layout/templates/layoutTemplates';
import type { TemplateName } from './layout/templates/layoutTemplates';
import PageStylePanel from './PageStylePanel';
import { DEFAULT_PAGE_STYLE } from './pageStyle';
import { reorder } from './layout/reorder';
import { paginate } from './layout/paginate';
import { countSpreads, getSpread, spreadIndexOfPage, spreadLabel } from './layout/getSpread';
import { useMediaQuery } from './useMediaQuery';
import { useTheme } from './theme/useTheme';
import { describePage } from './pageDescription';
import BookSpread from './BookSpread';
import type { BookPage } from './BookSpread';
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
const GAP_STEP = 10;
const INITIAL_PER_PAGE = 4;
const MAX_PER_PAGE = 12;
const NARROW_SCREEN = '(max-width: 720px)';
const CONTROL_ROW = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px' } as const;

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

function templateLabel(name: TemplateName): string {
  return name[0].toUpperCase() + name.slice(1);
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
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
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
  const goToSpread = (index: number) => setFirstPageIndex(index * pagesPerSpread);
  const canGoBack = currentSpread > 0;
  const canGoForward = currentSpread < spreadCount - 1;

  const layOutPage = (pageIndex: number, photos: BookPhoto[]) => ({
    pageIndex,
    description: describePage({ pageNumber: pageIndex + 1, pageCount: pages.length, photoCount: photos.length, template }),
    ...tryLayout(template, photos, columns, gap),
  });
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

  useEffect(() => {
    if (visiblePhotoKey) {
      ensureCaptions(visiblePhotoKey.split(','));
    }
  }, [visiblePhotoKey, ensureCaptions]);

  const globalIndex = (pageIndex: number, index: number) => pageIndex * perPage + index;
  const selectPhoto = (pageIndex: number, index: number) => {
    const photo = allPhotos[globalIndex(pageIndex, index)];
    if (photo?.status === 'loaded') {
      setSelectedPhotoId(photo.id);
    } else if (photo?.status === 'failed') {
      retryPhoto(photo.id);
    }
  };
  const swapPhotos = (pageIndex: number, fromIndex: number, toIndex: number) =>
    setPhotoOrder(
      reorder(
        allPhotos.map(({ id }) => id),
        globalIndex(pageIndex, fromIndex),
        globalIndex(pageIndex, toIndex),
      ),
    );

  const showPhotoAt = (index: number) => {
    const photo = allPhotos[index];
    if (photo) {
      setSelectedPhotoId(photo.id);
      setFirstPageIndex(Math.floor(index / perPage));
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

  useEffect(() => {
    if (selectedPhotoId) {
      return;
    }
    const turnPageWithArrows = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && currentSpread > 0) {
        setFirstPageIndex((currentSpread - 1) * pagesPerSpread);
      } else if (event.key === 'ArrowRight' && currentSpread < spreadCount - 1) {
        setFirstPageIndex((currentSpread + 1) * pagesPerSpread);
      }
    };
    window.addEventListener('keydown', turnPageWithArrows);
    return () => window.removeEventListener('keydown', turnPageWithArrows);
  }, [selectedPhotoId, currentSpread, spreadCount, pagesPerSpread]);

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)' }}>
      <header style={{ ...CONTROL_ROW, justifyContent: 'space-between' }}>
        <h1>Photo Book Layout</h1>
        <button onClick={toggleTheme} aria-pressed={theme === 'dark'}>
          Dark theme
        </button>
      </header>

      <div style={{ ...CONTROL_ROW, marginBottom: 16 }}>
        <label>
          Template{' '}
          <select
            value={template}
            onChange={(event) => {
              if (isTemplateName(event.target.value)) {
                setTemplate(event.target.value);
              }
            }}
          >
            {TEMPLATE_NAMES.map((name) => (
              <option key={name} value={name}>
                {templateLabel(name)}
              </option>
            ))}
          </select>
        </label>
        <div>
          Photos per page: {perPage}{' '}
          <button
            onClick={() => setPerPage((n) => Math.max(1, n - 1))}
            disabled={perPage <= 1}
            aria-label="Fewer photos per page"
          >
            -
          </button>
          <button
            onClick={() => setPerPage((n) => Math.min(MAX_PER_PAGE, n + 1))}
            disabled={perPage >= MAX_PER_PAGE}
            aria-label="More photos per page"
          >
            +
          </button>
        </div>
        <div title={template === 'grid' ? undefined : 'Only the grid template uses columns'}>
          Columns: {columns}{' '}
          <button
            onClick={() => setColumns((n) => Math.max(1, n - 1))}
            disabled={template !== 'grid'}
            aria-label="Fewer columns"
          >
            -
          </button>
          <button onClick={() => setColumns((n) => n + 1)} disabled={template !== 'grid'} aria-label="More columns">
            +
          </button>
        </div>
        <div>
          Gap: {gap}{' '}
          <button onClick={() => setGap((n) => Math.max(0, n - GAP_STEP))} aria-label="Smaller gap">
            -
          </button>
          <button onClick={() => setGap((n) => n + GAP_STEP)} aria-label="Larger gap">
            +
          </button>
        </div>
      </div>

      <PageStylePanel style={pageStyle} onChange={setPageStyle} />

      {error && <p style={{ color: 'var(--error)' }}>{error}</p>}
      {unavailableCaptionIds.length > 0 && (
        <p role="status" style={{ ...CONTROL_ROW, justifyContent: 'center', gap: 12, marginBottom: 12 }}>
          {CAPTIONS_UNAVAILABLE}.
          <button onClick={retryUnavailableCaptions}>Try again</button>
        </p>
      )}

      <BookSpread
        spreadIndex={currentSpread}
        pagesShown={pagesPerSpread}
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

      <div style={{ ...CONTROL_ROW, justifyContent: 'center', gap: 16, marginTop: 16 }}>
        <button onClick={() => goToSpread(currentSpread - 1)} disabled={!canGoBack} aria-label="Previous pages">
          ← Previous
        </button>
        <span aria-live="polite">{spread ? spreadLabel(spread, pages.length) : ''}</span>
        <button onClick={() => goToSpread(currentSpread + 1)} disabled={!canGoForward} aria-label="Next pages">
          Next →
        </button>
      </div>

      {selectedPhoto && (
        <PhotoOverlay
          photo={selectedPhoto}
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

      <footer style={{ marginTop: 16, fontSize: 14, color: 'var(--text)' }}>Photos from Pexels</footer>
    </div>
  );
}

export default App;
