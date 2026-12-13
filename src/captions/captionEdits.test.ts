import { describe, it, expect } from 'vitest';
import {
  MAX_CAPTION_LENGTH,
  loadEdits,
  removeEdit,
  saveEdits,
  setEdit,
} from './captionEdits';
import type { CaptionEdits, EditStorage } from './captionEdits';

function fakeStorage(initial: Record<string, string> = {}): EditStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

const STORAGE_KEY = 'photo-book:caption-edits';

describe('setEdit', () => {
  it('stores the trimmed text without changing the original', () => {
    const before: CaptionEdits = {};
    const after = setEdit(before, '1', '  Grandma laughing at the porch light.  ');

    expect(after).toEqual({ '1': 'Grandma laughing at the porch light.' });
    expect(before).toEqual({});
  });

  it('replaces an earlier edit', () => {
    expect(setEdit({ '1': 'Old lady by the window.' }, '1', 'Grandma by the window.')).toEqual({
      '1': 'Grandma by the window.',
    });
  });

  it('turns line breaks into spaces so the caption stays on one line', () => {
    expect(setEdit({}, '1', 'Grandma\nby the\r\nwindow.')).toEqual({ '1': 'Grandma by the window.' });
  });

  it('removes the edit when the text is empty', () => {
    expect(setEdit({ '1': 'Grandma.', '2': 'Kept.' }, '1', '   ')).toEqual({ '2': 'Kept.' });
  });

  it(`cuts text to ${MAX_CAPTION_LENGTH} characters`, () => {
    const edits = setEdit({}, '1', 'a'.repeat(MAX_CAPTION_LENGTH + 50));

    expect(edits['1']).toHaveLength(MAX_CAPTION_LENGTH);
  });
});

describe('removeEdit', () => {
  it('removes only that edit', () => {
    expect(removeEdit({ '1': 'A.', '4': 'B.' }, '1')).toEqual({ '4': 'B.' });
  });

  it('returns the same object when there is nothing to remove', () => {
    const edits = { '1': 'A.' };

    expect(removeEdit(edits, '9')).toBe(edits);
  });
});

describe('loadEdits', () => {
  it('reads saved edits', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ '1': 'Grandma.' }) });

    expect(loadEdits(storage)).toEqual({ '1': 'Grandma.' });
  });

  it.each([
    ['nothing saved', undefined],
    ['invalid JSON', '{not json'],
    ['a list instead of an object', '["a"]'],
    ['null', 'null'],
  ])('returns no edits for %s', (_, saved) => {
    const storage = fakeStorage(saved === undefined ? {} : { [STORAGE_KEY]: saved });

    expect(loadEdits(storage)).toEqual({});
  });

  it('drops entries that are not text', () => {
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify({ '1': 'Kept.', '2': 42, '3': '' }) });

    expect(loadEdits(storage)).toEqual({ '1': 'Kept.' });
  });

  it('returns no edits when storage cannot be read', () => {
    const storage: EditStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {},
    };

    expect(loadEdits(storage)).toEqual({});
  });
});

describe('saveEdits', () => {
  it('writes edits so loadEdits can read them back', () => {
    const storage = fakeStorage();

    saveEdits(storage, { '1': 'Grandma.' });

    expect(loadEdits(storage)).toEqual({ '1': 'Grandma.' });
  });

  it('does not throw when storage is full or blocked', () => {
    const storage: EditStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };

    expect(() => saveEdits(storage, { '1': 'Grandma.' })).not.toThrow();
  });
});
