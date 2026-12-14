import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { pexelsPageUrl } from './photos/pexels';
import { DEFAULT_TONE, TONES, isTone } from './captions/tones';
import type { Tone } from './captions/tones';
import type { CaptionEntry } from './captions/useCaptions';
import CaptionEditor from './CaptionEditor';
import { flipTransform, toCssTransform } from './layout/flipTransform';
import type { Rect } from './layout/flipTransform';
import { prefersReducedMotion } from './prefersReducedMotion';
import type { PhotoSource } from './photos/bookPhotos';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { neighbourIndex } from './layout/reorder';
import { positionOnPage } from './announcements';

export type PagePosition = { index: number; count: number };

type PhotoOverlayProps = {
  photo: PhotoSource;
  position: PagePosition | null;
  onMove: (step: -1 | 1) => void;
  caption: CaptionEntry | undefined;
  editedCaption: string | undefined;
  onSaveEdit: (text: string) => void;
  onChangeTone: (tone: Tone) => void;
  onRegenerate: () => void;
  getOriginRect: () => Rect | null;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  onClose: () => void;
};

const ENLARGE_DURATION_MS = 250;
const ENLARGE_EASING = 'cubic-bezier(0.2, 0, 0, 1)';

function captionText(caption: CaptionEntry | undefined): string {
  if (caption === undefined || caption.status === 'loading') {
    return 'Writing a caption…';
  }
  return caption.status === 'done' ? caption.text : caption.message;
}

const FOCUSABLE = 'button:not(:disabled), a[href], select:not(:disabled), input:not(:disabled)';

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.matches('input, select, textarea');
}

function keepFocusInside(event: ReactKeyboardEvent<HTMLDivElement>): void {
  if (event.key !== 'Tab') {
    return;
  }
  const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first || !last) {
    return;
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function toneLabel(tone: Tone): string {
  return tone[0].toUpperCase() + tone.slice(1);
}

function PhotoOverlay({
  photo,
  position,
  onMove,
  caption,
  editedCaption,
  onSaveEdit,
  onChangeTone,
  onRegenerate,
  getOriginRect,
  onPrevious,
  onNext,
  onClose,
}: PhotoOverlayProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const hasGrownRef = useRef(false);
  const closingRef = useRef(false);

  const growFromPage = () => {
    const image = imageRef.current;
    const origin = getOriginRect();
    const alreadyGrown = hasGrownRef.current;
    hasGrownRef.current = true;
    if (alreadyGrown || !image || !origin || prefersReducedMotion()) {
      return;
    }
    const startTransform = toCssTransform(flipTransform(origin, image.getBoundingClientRect()));
    image.animate([{ transform: startTransform }, { transform: 'none' }], {
      duration: ENLARGE_DURATION_MS,
      easing: ENLARGE_EASING,
    });
  };

  const requestClose = () => {
    if (closingRef.current) {
      return;
    }
    const image = imageRef.current;
    const origin = getOriginRect();
    if (!image || !origin || prefersReducedMotion()) {
      onClose();
      return;
    }
    closingRef.current = true;
    const endTransform = toCssTransform(flipTransform(origin, image.getBoundingClientRect()));
    const timing = {
      duration: ENLARGE_DURATION_MS,
      easing: ENLARGE_EASING,
      fill: 'forwards' as const,
    };
    backdropRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], timing);
    chromeRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], {
      ...timing,
      duration: ENLARGE_DURATION_MS / 2,
    });
    image.animate([{ transform: 'none' }, { transform: endTransform }], timing).finished.then(onClose, onClose);
  };

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      requestClose();
    } else if (!isTypingTarget(event.target) && event.key === 'ArrowLeft') {
      onPrevious?.();
    } else if (!isTypingTarget(event.target) && event.key === 'ArrowRight') {
      onNext?.();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const editing = editingPhotoId === photo.id;
  const setEditing = (isEditing: boolean) => setEditingPhotoId(isEditing ? photo.id : null);
  const alt = `Pexels photo ${photo.id}`;
  const isLoading = caption === undefined || caption.status === 'loading';
  const generatedCaption = caption?.status === 'done' ? caption.text : '';

  const regenerate = () => {
    setEditing(false);
    onRegenerate();
  };

  const saveCaption = (text: string) => {
    onSaveEdit(text);
    setEditing(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onKeyDown={keepFocusInside}
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        color: 'var(--overlay-text)',
      }}
    >
      <div
        ref={backdropRef}
        className="overlay-backdrop overlay-fade-in"
        aria-hidden="true"
      />
      <img
        ref={imageRef}
        src={photo.url}
        alt={alt}
        className="overlay-image"
        onLoad={growFromPage}
        style={{
          position: 'relative',
          maxWidth: 'min(92vw, 1000px)',
          maxHeight: '65vh',
          transformOrigin: '0 0',
        }}
      />
      <div
        ref={chromeRef}
        className="overlay-fade-in"
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          maxWidth: '92vw',
          padding: '0 8px',
        }}
      >
        {editing ? (
          <CaptionEditor
            initialText={editedCaption ?? generatedCaption}
            onSave={saveCaption}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <p
            aria-live="polite"
            className="overlay-caption"
            style={{
              opacity: editedCaption || caption?.status === 'done' ? 1 : 0.7,
            }}
          >
            {editedCaption ?? captionText(caption)}
            {editedCaption && <span style={{ marginLeft: 8, fontSize: 12, opacity: 0.7 }}>(edited)</span>}
          </p>
        )}
        {position && position.count > 1 && (
          <div className="overlay-move">
            {([-1, 1] as const).map((step) => (
              <button
                key={step}
                type="button"
                aria-disabled={neighbourIndex(position.index, step, position.count) === null}
                onClick={() => neighbourIndex(position.index, step, position.count) !== null && onMove(step)}
                style={{ order: step }}
              >
                {step === -1 ? 'Move earlier' : 'Move later'}
              </button>
            ))}
            <p aria-live="polite">{positionOnPage(position.index, position.count)}</p>
          </div>
        )}
        <p style={{ margin: 0, fontSize: 14, opacity: 0.8 }}>
          <a href={pexelsPageUrl(photo.id)} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
            View this photo on Pexels
          </a>
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, alignItems: 'center' }}>
          <button
            className="icon-button"
            onClick={onPrevious ?? undefined}
            disabled={!onPrevious}
            aria-label="Previous photo"
          >
            ‹
          </button>
          <label title={editedCaption ? 'Regenerate to choose a tone again' : undefined}>
            Tone{' '}
            <select
              value={caption?.tone ?? DEFAULT_TONE}
              disabled={editedCaption !== undefined}
              onChange={(event) => {
                if (isTone(event.target.value)) {
                  setEditing(false);
                  onChangeTone(event.target.value);
                }
              }}
            >
              {TONES.map((option) => (
                <option key={option} value={option}>
                  {toneLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <button onClick={() => setEditing(true)} disabled={editing || (isLoading && !editedCaption)}>
            Edit
          </button>
          <button onClick={regenerate} disabled={isLoading}>
            Regenerate
          </button>
          <button className="icon-button" onClick={onNext ?? undefined} disabled={!onNext} aria-label="Next photo">
            ›
          </button>
          <button autoFocus={!editing} onClick={requestClose} aria-label="Close photo">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default PhotoOverlay;
