import { useState } from 'react';
import { loadEdits, removeEdit, saveEdits, setEdit } from './captionEdits';
import type { CaptionEdits } from './captionEdits';

export type CaptionEditsState = {
  edits: CaptionEdits;
  saveEdit: (key: string, text: string) => void;
  discardEdit: (key: string) => void;
};

export function useCaptionEdits(): CaptionEditsState {
  const [edits, setEdits] = useState<CaptionEdits>(() => loadEdits(window.localStorage));

  const update = (change: (current: CaptionEdits) => CaptionEdits) => {
    setEdits((current) => {
      const next = change(current);
      saveEdits(window.localStorage, next);
      return next;
    });
  };

  return {
    edits,
    saveEdit: (key, text) => update((current) => setEdit(current, key, text)),
    discardEdit: (key) => update((current) => removeEdit(current, key)),
  };
}
