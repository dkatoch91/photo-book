import { useEffect, useState } from 'react';
import { pexelsPageUrl } from './photos/pexels';
import { DEFAULT_TONE, TONES, isTone } from './captions/tones';
import type { Tone } from './captions/tones';
import type { CaptionEntry } from './captions/useCaptions';
import CaptionEditor from './CaptionEditor';
import type { PexelsPhoto } from './photos/usePexelsPhotos';

type PhotoOverlayProps = {
  photo: PexelsPhoto;
  caption: CaptionEntry | undefined;
  editedCaption: string | undefined;
  onSaveEdit: (text: string) => void;
  onChangeTone: (tone: Tone) => void;
  onRegenerate: () => void;
  onClose: () => void;
};

function captionText(caption: CaptionEntry | undefined): string {
  if (caption === undefined || caption.status === 'loading') {
    return 'Writing a caption…';
  }
  return caption.status === 'done' ? caption.text : caption.message;
}

function toneLabel(tone: Tone): string {
  return tone[0].toUpperCase() + tone.slice(1);
}

function PhotoOverlay({
  photo,
  caption,
  editedCaption,
  onSaveEdit,
  onChangeTone,
  onRegenerate,
  onClose,
}: PhotoOverlayProps) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const [editing, setEditing] = useState(false);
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
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        background: 'rgba(0, 0, 0, 0.75)',
        color: 'white',
      }}
    >
      <img src={photo.url} alt={alt} style={{ maxWidth: '80vw', maxHeight: '70vh' }} />
      {editing ? (
        <CaptionEditor
          initialText={editedCaption ?? generatedCaption}
          onSave={saveCaption}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <p
          aria-live="polite"
          style={{ margin: 0, fontFamily: 'Georgia, serif', opacity: editedCaption || caption?.status === 'done' ? 1 : 0.7 }}
        >
          {editedCaption ?? captionText(caption)}
          {editedCaption && <span style={{ marginLeft: 8, fontSize: 12, opacity: 0.7 }}>(edited)</span>}
        </p>
      )}
      <p style={{ margin: 0, fontSize: 14, opacity: 0.8 }}>
        <a href={pexelsPageUrl(photo.id)} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
          View this photo on Pexels
        </a>
      </p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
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
        <button autoFocus={!editing} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

export default PhotoOverlay;
