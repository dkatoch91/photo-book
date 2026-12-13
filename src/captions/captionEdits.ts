// Edited captions by photo ID; an edit overrides the generated caption.
export type CaptionEdits = Record<string, string>;
export type EditStorage = Pick<Storage, 'getItem' | 'setItem'>;

export const MAX_CAPTION_LENGTH = 200;
const STORAGE_KEY = 'photo-book:caption-edits';

function cleanCaption(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_CAPTION_LENGTH);
}

export function removeEdit(edits: CaptionEdits, key: string): CaptionEdits {
  if (!(key in edits)) {
    return edits;
  }
  const rest = { ...edits };
  delete rest[key];
  return rest;
}

export function setEdit(edits: CaptionEdits, key: string, text: string): CaptionEdits {
  const caption = cleanCaption(text);
  return caption ? { ...edits, [key]: caption } : removeEdit(edits, key);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function loadEdits(storage: EditStorage): CaptionEdits {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}');
    if (!isRecord(parsed)) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''),
    );
  } catch {
    return {};
  }
}

export function saveEdits(storage: EditStorage, edits: CaptionEdits): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(edits));
  } catch {
    // Storage full or blocked: the edit still shows until the page reloads.
  }
}
