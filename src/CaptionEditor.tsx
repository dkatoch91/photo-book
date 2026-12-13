import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { MAX_CAPTION_LENGTH } from './captions/captionEdits';

type CaptionEditorProps = {
  initialText: string;
  onSave: (text: string) => void;
  onCancel: () => void;
};

function CaptionEditor({ initialText, onSave, onCancel }: CaptionEditorProps) {
  const [draft, setDraft] = useState(initialText);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      onSave(draft);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <div style={{ display: 'flex', gap: 8, width: 'min(600px, 80vw)' }}>
      <input
        autoFocus
        aria-label="Caption"
        value={draft}
        maxLength={MAX_CAPTION_LENGTH}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        style={{ flex: 1, fontSize: 16, padding: '4px 8px' }}
      />
      <button onClick={() => onSave(draft)}>Save</button>
      <button onClick={onCancel}>Cancel</button>
    </div>
  );
}

export default CaptionEditor;
